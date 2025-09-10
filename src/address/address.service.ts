import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import {
  AddressDto,
  AddressStatus,
  ValidateAddressRequestDto,
  ValidateAddressResponseDto,
} from '../dto/address.dto';

@Injectable()
export class AddressService {
  private readonly logger = new Logger(AddressService.name);
  private readonly googleApiUrl = 'https://addressvalidation.googleapis.com/v1:validateAddress';

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  async validateAddress(dto: ValidateAddressRequestDto): Promise<ValidateAddressResponseDto> {
    try {
      this.logger.log(`Validating address: ${dto.address}`);
      const apiKey = this.configService.get<string>('GOOGLE_API_KEY');

      if (!apiKey) {
        throw new Error('Google API key not configured');
      }

      const response = await firstValueFrom(
        this.httpService.post(
          `${this.googleApiUrl}?key=${apiKey}`,
          {
            address: {
              addressLines: [dto.address],
              regionCode: 'US',
            },
            enableUspsCass: true,
          },
        ),
      );

      if (response.status === 200 && response.data?.result) {
        return this.processGoogleResponse(dto.address, response.data.result);
      }

      return {
        status: AddressStatus.UNVERIFIABLE,
        originalAddress: dto.address,
        message: 'No validation result received',
        confidence: 'low',
        source: 'Google Address Validation API',
      };

    } catch (error) {
      // Crear un error personalizado con status code
      if (error.response && error.response.data) {
        const googleError = error.response.data.error;
        if (googleError && googleError.message) {
          const customError = new Error(googleError.message);
          (customError as any).statusCode = error.response.status;
          throw customError;
        }
      }
      
      // Fallback al mensaje original
      throw new Error(`Failed to validate address: ${error.message}`);
    }
  }

  private processGoogleResponse(
    originalAddress: string,
    result: any,
  ): ValidateAddressResponseDto {
    const { verdict, address } = result;

    // Determine status based on Google's verdict
    let status: AddressStatus;
    let confidence: 'high' | 'medium' | 'low';
    let message: string;

    if (verdict.possibleNextAction === 'FIX' || !verdict.addressComplete) {
      status = AddressStatus.UNVERIFIABLE;
      confidence = 'low';
      message = 'Address needs fixing or is incomplete';
    } else if (verdict.hasInferredComponents) {
      status = AddressStatus.CORRECTED;
      confidence = 'medium';
      message = 'Address corrected and validated';
    } else {
      status = AddressStatus.VALID;
      confidence = 'high';
      message = 'Address validated successfully';
    }

    // Build validated address from Google's response
    const validatedAddress = this.buildValidatedAddress(address);

    return {
      status,
      originalAddress,
      validatedAddress,
      confidence,
      message,
      source: 'Google Address Validation API',
    };
  }

  private buildValidatedAddress(address: any): AddressDto {
    const components = address.addressComponents || [];
    
    const streetNumber = this.findComponent(components, 'street_number');
    const route = this.findComponent(components, 'route');
    const city = this.findComponent(components, 'locality');
    const state = this.findComponent(components, 'administrative_area_level_1');
    const zipCode = this.findComponent(components, 'postal_code');

    return {
      street: route ? `${streetNumber || ''} ${route}`.trim() : '',
      number: streetNumber || '',
      city: city || '',
      state: state || '',
      zipCode: zipCode || '',
    };
  }

  private findComponent(components: any[], type: string): string {
    const component = components.find(c => c.componentType === type);
    return component?.componentName?.text || '';
  }
}
