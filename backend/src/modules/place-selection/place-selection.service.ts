import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { AppException } from '../../common/exceptions/app-exception';
import { PrismaService } from '../../prisma/prisma.service';
import { PlaceCandidateQueryDto } from './dto/place-candidate-query.dto';
import {
  CreatePlaceRegistrationRequestDto,
  ReviewPlaceRegistrationRequestDto,
} from './dto/place-request.dto';

@Injectable()
export class PlaceSelectionService {
  constructor(private readonly prisma: PrismaService) {}

  async findCandidates(query: PlaceCandidateQueryDto) {
    const keyword = query.keyword?.trim();
    const mountainWhere: Prisma.MountainWhereInput = {
      prefecture: query.prefecture,
      isPublished: true,
      sourceUrl: { not: null },
      verifiedAt: { not: null },
      ...(keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { nameKana: { contains: keyword, mode: 'insensitive' } },
              { aliases: { has: keyword } },
            ],
          }
        : {}),
    };
    const siteWhere: Prisma.SacredSiteWhereInput = {
      prefecture: query.prefecture,
      isPublished: true,
      sourceUrl: { not: null },
      verifiedAt: { not: null },
      ...(keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { nameKana: { contains: keyword, mode: 'insensitive' } },
              { aliases: { has: keyword } },
              { workTitle: { contains: keyword, mode: 'insensitive' } },
              { mountain: { is: { name: { contains: keyword, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };

    const [mountains, sites] = await Promise.all([
      query.type === 'sacred_site'
        ? Promise.resolve([])
        : this.prisma.mountain.findMany({
            where: mountainWhere,
            select: {
              id: true,
              name: true,
              nameKana: true,
              prefecture: true,
              latitude: true,
              longitude: true,
              sourceUrl: true,
              verifiedAt: true,
            },
            orderBy: { nameKana: 'asc' },
            take: 50,
          }),
      query.type === 'mountain'
        ? Promise.resolve([])
        : this.prisma.sacredSite.findMany({
            where: siteWhere,
            select: {
              id: true,
              name: true,
              nameKana: true,
              prefecture: true,
              latitude: true,
              longitude: true,
              sourceUrl: true,
              verifiedAt: true,
              mountain: { select: { id: true, name: true } },
            },
            orderBy: { name: 'asc' },
            take: 50,
          }),
    ]);

    return [
      ...mountains.map((mountain) => ({
        type: 'mountain' as const,
        id: mountain.id,
        name: mountain.name,
        nameKana: mountain.nameKana,
        prefecture: mountain.prefecture,
        lat: Number(mountain.latitude),
        lng: Number(mountain.longitude),
        sourceUrl: mountain.sourceUrl,
        verifiedAt: mountain.verifiedAt?.toISOString() ?? null,
        mountain: null,
      })),
      ...sites.map((site) => ({
        type: 'sacred_site' as const,
        id: site.id,
        name: site.name,
        nameKana: site.nameKana,
        prefecture: site.prefecture,
        lat: Number(site.latitude),
        lng: Number(site.longitude),
        sourceUrl: site.sourceUrl,
        verifiedAt: site.verifiedAt?.toISOString() ?? null,
        mountain: site.mountain,
      })),
    ];
  }

  async createRequest(userId: string, dto: CreatePlaceRegistrationRequestDto) {
    const duplicate = await this.prisma.placeRegistrationRequest.findFirst({
      where: {
        requesterUserId: userId,
        placeType: dto.placeType,
        prefecture: dto.prefecture,
        name: { equals: dto.name, mode: 'insensitive' },
        status: 'pending',
      },
      select: { id: true },
    });
    if (duplicate) throw AppException.conflict('同じ場所の確認待ち申請がすでにあります');

    return this.prisma.placeRegistrationRequest.create({
      data: {
        requesterUserId: userId,
        placeType: dto.placeType,
        name: dto.name,
        prefecture: dto.prefecture,
        referenceUrl: dto.referenceUrl || null,
        note: dto.note || null,
      },
    });
  }

  findMyRequests(userId: string) {
    return this.prisma.placeRegistrationRequest.findMany({
      where: { requesterUserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllRequests(status?: string) {
    return this.prisma.placeRegistrationRequest.findMany({
      where: status ? { status } : undefined,
      include: {
        requester: { select: { id: true, name: true, email: true } },
        approvedMountain: { select: { id: true, name: true } },
        approvedSite: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async reviewRequest(
    requestId: string,
    reviewerUserId: string,
    dto: ReviewPlaceRegistrationRequestDto,
  ) {
    const request = await this.prisma.placeRegistrationRequest.findUnique({
      where: { id: requestId },
    });
    if (!request) throw AppException.notFound('未登録場所申請が見つかりません');
    if (request.status !== 'pending') throw AppException.conflict('この申請は審査済みです');

    if (dto.status === 'rejected') {
      if (!dto.rejectionReason) throw AppException.conflict('却下理由を入力してください');
      return this.prisma.placeRegistrationRequest.update({
        where: { id: requestId },
        data: {
          status: 'rejected',
          reviewerUserId,
          reviewedAt: new Date(),
          rejectionReason: dto.rejectionReason,
        },
      });
    }

    if (!dto.approvedPlaceId) {
      throw AppException.conflict('承認済みマスタIDを指定してください');
    }
    const approved =
      request.placeType === 'mountain'
        ? await this.prisma.mountain.findFirst({
            where: { id: dto.approvedPlaceId, isPublished: true },
            select: { id: true },
          })
        : await this.prisma.sacredSite.findFirst({
            where: { id: dto.approvedPlaceId, isPublished: true },
            select: { id: true },
          });
    if (!approved) throw AppException.notFound('指定された公開済みマスタが見つかりません');

    return this.prisma.placeRegistrationRequest.update({
      where: { id: requestId },
      data: {
        status: 'approved',
        reviewerUserId,
        reviewedAt: new Date(),
        approvedMountainId: request.placeType === 'mountain' ? approved.id : null,
        approvedSiteId: request.placeType === 'sacred_site' ? approved.id : null,
      },
    });
  }
}
