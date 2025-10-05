import { IsString, IsIn, IsNumber, Min, Max } from 'class-validator';

export class CreateAssignmentDto {
    @IsString()
    instructions: string;

    @IsIn(['strict', 'loose'])
    mode: 'strict' | 'loose';

    @IsNumber()
    @Min(1)
    @Max(1000) 
    totalMarks: number;
}
