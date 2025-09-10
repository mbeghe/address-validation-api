import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AddressService } from './address.service';
import { AddressStatus, ValidateAddressRequestDto } from '../dto/address.dto';

describe('AddressService', () => {
  let service: AddressService;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockHttpService = {
    post: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string, defaultValue?: string) => {
      if (key === 'GOOGLE_API_KEY') return 'test-api-key';
      return defaultValue;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AddressService>(AddressService);
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateAddress', () => {
    it('should validate a valid address successfully', async () => {
      const request: ValidateAddressRequestDto = {
        address: '1600 Amphitheatre Parkway, Mountain View, CA 94043',
      };

      const mockGoogleResponse = {
        status: 200,
        data: {
          result: {
            verdict: {
              inputGranularity: 'PREMISE',
              validationGranularity: 'PREMISE',
              geocodeGranularity: 'PREMISE',
              addressComplete: true,
              hasInferredComponents: false,
              possibleNextAction: 'ACCEPT',
            },
            address: {
              formattedAddress: '1600 Amphitheatre Parkway, Mountain View, CA 94043, USA',
              postalAddress: {
                regionCode: 'US',
                languageCode: 'en',
                postalCode: '94043',
                administrativeArea: 'CA',
                locality: 'Mountain View',
                addressLines: ['1600 Amphitheatre Pkwy'],
              },
              addressComponents: [
                {
                  componentName: { text: '1600' },
                  componentType: 'street_number',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'Amphitheatre Parkway' },
                  componentType: 'route',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'Mountain View' },
                  componentType: 'locality',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'CA' },
                  componentType: 'administrative_area_level_1',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: '94043' },
                  componentType: 'postal_code',
                  confirmationLevel: 'CONFIRMED',
                },
              ],
            },
            uspsData: {
              standardizedAddress: {
                firstAddressLine: '1600 AMPHITHEATRE PKWY',
                cityStateZipAddressLine: 'MOUNTAIN VIEW CA 94043',
                city: 'MOUNTAIN VIEW',
                state: 'CA',
                zipCode: '94043',
              },
              dpvConfirmation: 'Y',
            },
          },
          responseId: 'test-response-id',
        },
      };

      mockHttpService.post.mockReturnValue(of(mockGoogleResponse));

      const result = await service.validateAddress(request);

      expect(result.status).toBe(AddressStatus.VALID);
      expect(result.validatedAddress).toBeDefined();
      expect(result.validatedAddress?.street).toBe('1600 Amphitheatre Parkway');
      expect(result.validatedAddress?.city).toBe('Mountain View');
      expect(result.validatedAddress?.state).toBe('CA');
      expect(result.validatedAddress?.zipCode).toBe('94043');
      expect(result.confidence).toBe('high');
      expect(result.source).toBe('Google Address Validation API');
    });

    it('should handle corrected addresses', async () => {
      const request: ValidateAddressRequestDto = {
        address: '123 Main St, New York, California 10001',
      };

      const mockGoogleResponse = {
        status: 200,
        data: {
          result: {
            verdict: {
              inputGranularity: 'PREMISE',
              validationGranularity: 'PREMISE',
              geocodeGranularity: 'PREMISE',
              addressComplete: true,
              hasInferredComponents: true,
              possibleNextAction: 'ACCEPT',
            },
            address: {
              formattedAddress: '123 Main St, New York, NY 10001, USA',
              postalAddress: {
                regionCode: 'US',
                languageCode: 'en',
                postalCode: '10001',
                administrativeArea: 'NY',
                locality: 'New York',
                addressLines: ['123 Main St'],
              },
              addressComponents: [
                {
                  componentName: { text: '123' },
                  componentType: 'street_number',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'Main St' },
                  componentType: 'route',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'New York' },
                  componentType: 'locality',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'NY' },
                  componentType: 'administrative_area_level_1',
                  confirmationLevel: 'INFERRED',
                  inferred: true,
                },
                {
                  componentName: { text: '10001' },
                  componentType: 'postal_code',
                  confirmationLevel: 'CONFIRMED',
                },
              ],
            },
          },
          responseId: 'test-response-id',
        },
      };

      mockHttpService.post.mockReturnValue(of(mockGoogleResponse));

      const result = await service.validateAddress(request);

      expect(result.status).toBe(AddressStatus.CORRECTED);
      expect(result.confidence).toBe('medium');
      expect(result.validatedAddress?.state).toBe('NY');
    });

    it('should handle incomplete addresses', async () => {
      const request: ValidateAddressRequestDto = {
        address: '123 Main St',
      };

      const mockGoogleResponse = {
        status: 200,
        data: {
          result: {
            verdict: {
              inputGranularity: 'ROUTE',
              validationGranularity: 'ROUTE',
              geocodeGranularity: 'ROUTE',
              addressComplete: false,
              hasInferredComponents: false,
              possibleNextAction: 'SUGGEST',
            },
            address: {
              formattedAddress: '123 Main St, USA',
              postalAddress: {
                regionCode: 'US',
                languageCode: 'en',
                addressLines: ['123 Main St'],
              },
              addressComponents: [
                {
                  componentName: { text: '123' },
                  componentType: 'street_number',
                  confirmationLevel: 'CONFIRMED',
                },
                {
                  componentName: { text: 'Main St' },
                  componentType: 'route',
                  confirmationLevel: 'CONFIRMED',
                },
              ],
            },
          },
          responseId: 'test-response-id',
        },
      };

      mockHttpService.post.mockReturnValue(of(mockGoogleResponse));

      const result = await service.validateAddress(request);

      expect(result.status).toBe(AddressStatus.UNVERIFIABLE);
      expect(result.message).toBe('Address needs fixing or is incomplete');
      expect(result.confidence).toBe('low');
    });

    it('should handle API errors', async () => {
      const request: ValidateAddressRequestDto = {
        address: '123 Main St, New York, NY 10001',
      };

      mockHttpService.post.mockReturnValue(
        throwError(() => new Error('API Error')),
      );

      await expect(service.validateAddress(request)).rejects.toThrow('Failed to validate address');
    });

    it('should handle missing API key', async () => {
      mockConfigService.get.mockImplementation((key: string) => {
        if (key === 'GOOGLE_API_KEY') return undefined;
        return undefined;
      });

      const request: ValidateAddressRequestDto = {
        address: '123 Main St, New York, NY 10001',
      };

      await expect(service.validateAddress(request)).rejects.toThrow('Google API key not configured');
    });

    it('should handle addresses that need fixing', async () => {
      mockConfigService.get.mockImplementation((key: string, defaultValue?: string) => {
        if (key === 'GOOGLE_API_KEY') return 'test-api-key';
        return defaultValue;
      });

      const request: ValidateAddressRequestDto = {
        address: 'jejejejeej',
      };

      const mockGoogleResponse = {
        status: 200,
        data: {
          result: {
            verdict: {
              inputGranularity: 'LOCALITY',
              validationGranularity: 'LOCALITY',
              geocodeGranularity: 'LOCALITY',
              addressComplete: false,
              hasInferredComponents: false,
              possibleNextAction: 'FIX',
            },
            address: {
              formattedAddress: 'jejejejeej, USA',
              postalAddress: {
                regionCode: 'US',
                languageCode: 'en',
                addressLines: [],
              },
              addressComponents: [
                {
                  componentName: { text: 'jejejejeej' },
                  componentType: 'locality',
                  confirmationLevel: 'UNCONFIRMED_BUT_PLAUSIBLE',
                },
              ],
            },
          },
          responseId: 'test-response-id',
        },
      };

      mockHttpService.post.mockReturnValue(of(mockGoogleResponse));

      const result = await service.validateAddress(request);

      expect(result.status).toBe(AddressStatus.UNVERIFIABLE);
      expect(result.message).toBe('Address needs fixing or is incomplete');
      expect(result.confidence).toBe('low');
    });
  });
});
