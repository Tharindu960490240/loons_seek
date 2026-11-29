import { Controller, Get, Module } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Category, Company, Job, JobStatus, Role, User } from '../entities';
import { DISTRICTS } from '../common/constants';

@Controller('meta')
export class MetaController {
  constructor(private db: DataSource) {}

  @Get('categories')
  async categories() {
    const cats = await this.db.getRepository(Category).find({ order: { nameEn: 'ASC' } });
    const counts: { categoryId: string; count: string }[] = await this.db
      .getRepository(Job)
      .createQueryBuilder('j')
      .select('j.categoryId', 'categoryId')
      .addSelect('COUNT(*)', 'count')
      .where('j.status = :s AND j.expiresAt > now()', { s: JobStatus.APPROVED })
      .groupBy('j.categoryId')
      .getRawMany();
    const map = new Map(counts.map((c) => [c.categoryId, Number(c.count)]));
    return cats.map((c) => ({ ...c, jobCount: map.get(c.id) ?? 0 }));
  }

  @Get('districts')
  districts() {
    return DISTRICTS;
  }

  @Get('stats')
  async stats() {
    const [jobs, companies, seekers] = await Promise.all([
      this.db.getRepository(Job).createQueryBuilder('j').where('j.status = :s AND j.expiresAt > now()', { s: JobStatus.APPROVED }).getCount(),
      this.db.getRepository(Company).count(),
      this.db.getRepository(User).count({ where: { role: Role.SEEKER } }),
    ]);
    return { jobs, companies, seekers };
  }
}

@Module({ controllers: [MetaController] })
export class MetaModule {}
