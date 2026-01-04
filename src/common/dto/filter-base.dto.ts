import { IsOptional, IsString } from 'class-validator';

/**
 * Base filter DTO with common search functionality
 * Extend this in specific filter DTOs
 */
export class FilterBaseDto {
  @IsOptional()
  @IsString()
  search?: string;
}
