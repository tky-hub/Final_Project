import { Module } from '@nestjs/common';
import { LocationNormalizeModule } from '../../../ai/location-normalize/location-normalize.module';
import { LocationResolveController } from './location-resolve.controller';
import { LocationResolveService } from './location-resolve.service';
import { GoogleMapsClient } from './geocoding/google-maps.client';
import { AuthModule } from '../../../auth/auth.module';

@Module({
  imports: [AuthModule, LocationNormalizeModule],
  controllers: [LocationResolveController],
  providers: [LocationResolveService, GoogleMapsClient],
})
export class LocationResolveModule {}
