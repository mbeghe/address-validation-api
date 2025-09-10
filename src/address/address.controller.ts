import { Body, Controller, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { AddressService } from './address.service';
import { ValidateAddressRequestDto, ValidateAddressResponseDto } from '../dto/address.dto';

@Controller('api/v1')
export class AddressController {
  constructor(private readonly addressService: AddressService) {}

  @Post('validate-address')
  @UsePipes(new ValidationPipe({ transform: true }))
  async validateAddress(
    @Body() request: ValidateAddressRequestDto,
  ): Promise<ValidateAddressResponseDto> {
    return this.addressService.validateAddress(request);
  }
}

