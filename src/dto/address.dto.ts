import { IsString, IsNotEmpty, IsOptional, IsEnum, IsArray } from 'class-validator';

export enum AddressStatus {
  VALID = 'valid',
  CORRECTED = 'corrected',
  UNVERIFIABLE = 'unverifiable',
}

export class ValidateAddressRequestDto {
  @IsString()
  @IsNotEmpty()
  address: string;
}

export class AddressDto {
  @IsString()
  street: string;

  @IsOptional()
  @IsString()
  number?: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  zipCode: string;

  @IsOptional()
  @IsString()
  unit?: string;
}

export class ValidateAddressResponseDto {
  @IsEnum(AddressStatus)
  status: AddressStatus;

  @IsString()
  originalAddress: string;

  @IsOptional()
  validatedAddress?: AddressDto;

  @IsString()
  confidence: 'high' | 'medium' | 'low';

  @IsString()
  message: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  corrections?: string[];

  @IsString()
  source: string;
}

