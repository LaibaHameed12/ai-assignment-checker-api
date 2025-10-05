import { Controller, Post, Body, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AssignmentsService } from './assignments.service';
import { CreateAssignmentDto } from './dto/create-assignment.dto';

@Controller('assignments')
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post('upload')
  @UseInterceptors(FilesInterceptor('files'))
  async uploadAssignments(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() dto: CreateAssignmentDto,
  ) {
    try {
      const { results, csv } = await this.assignmentsService.processAssignments(files, dto);

      // ✅ Return as JSON
      return {
        success: true,
        results,
        csv, // CSV string included here
      };
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Processing failed' };
    }
  }
}
