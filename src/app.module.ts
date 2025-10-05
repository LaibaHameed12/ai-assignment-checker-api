import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { AssignmentsModule } from './assignments/assignments.module';


@Module({
  imports: [ ConfigModule.forRoot({ isGlobal: true }),
    AssignmentsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
