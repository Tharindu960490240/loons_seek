import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, Injectable, Logger, Module, NotFoundException, Param, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SkipThrottle } from '@nestjs/throttler';
import { featuredEnabled } from '../common/constants';

/** Refuses new featured purchases while the feature is switched off. */
const assertFeaturedOn = () => {
  if (!featuredEnabled()) throw new ForbiddenException('Featured listings are not available right now. Posting jobs is free.');
};
import { createHash, randomBytes } from 'crypto';
import { Job, Payment, PaymentStatus, Role } from '../entities';
import { NotificationsService } from '../alerts/notifications.service';
import { receiptEmail } from '../emails/templates';
import { AlertsModule } from '../alerts/alerts.module';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';

const md5 = (s: string) => createHash('md5').update(s).digest('hex').toUpperCase();

/**
 * PayHere checkout for "featured job" upgrades.
 * Docs: https://support.payhere.lk/api-&-mobile-sdk/checkout-api
 */
@Injectable()
export class PaymentsService {
  private readonly log = new Logger('PayHere');
  constructor(
    @InjectRepository(Payment) private payments: Repository<Payment>,
    @InjectRepository(Job) private jobs: Repository<Job>,
    private config: ConfigService,
    private notify: NotificationsService,
  ) {}

  private get merchantId() {
    return this.config.get<string>('PAYHERE_MERCHANT_ID') || '';
  }
  private get secret() {
    return this.config.get<string>('PAYHERE_MERCHANT_SECRET') || '';
  }
  get devMode() {
    return !this.merchantId || !this.secret;
  }

  pricing() {
    return {
      amount: Number(this.config.get('FEATURED_JOB_PRICE', 2500)),
      days: Number(this.config.get('FEATURED_JOB_DAYS', 30)),
      currency: 'LKR',
      devMode: this.devMode,
    };
  }

  async startFeatured(userId: string, jobId: string) {
    const job = await this.jobs.findOne({ where: { id: jobId }, relations: { company: { owner: true } } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.company!.ownerId !== userId) throw new ForbiddenException();
    const owner = job.company!.owner!;

    const { amount, days, currency } = this.pricing();
    const orderId = `RL${Date.now()}${randomBytes(2).toString('hex').toUpperCase()}`;
    await this.payments.insert({ orderId, jobId, companyId: job.companyId, amount, currency, days });

    const amountStr = amount.toFixed(2);
    const site = this.config.get('FRONTEND_URL', 'http://localhost:3000');
    const api = this.config.get('API_PUBLIC_URL', 'http://localhost:4000');
    const [first, ...rest] = owner.name.split(' ');

    return {
      orderId,
      devMode: this.devMode,
      action: this.config.get('PAYHERE_SANDBOX', 'true') === 'true'
        ? 'https://sandbox.payhere.lk/pay/checkout'
        : 'https://www.payhere.lk/pay/checkout',
      fields: {
        merchant_id: this.merchantId,
        return_url: `${site}/employer?paid=${orderId}`,
        cancel_url: `${site}/employer?cancelled=${orderId}`,
        notify_url: `${api}/api/payments/payhere/notify`,
        order_id: orderId,
        items: `Featured job: ${job.title}`.slice(0, 100),
        currency,
        amount: amountStr,
        first_name: first || 'Employer',
        last_name: rest.join(' ') || '-',
        email: owner.email,
        phone: owner.phone ?? '0770000000',
        address: job.city ?? job.district,
        city: job.district,
        country: 'Sri Lanka',
        hash: this.devMode ? '' : md5(this.merchantId + orderId + amountStr + currency + md5(this.secret)),
      },
    };
  }

  /** Server-to-server callback from PayHere. */
  async handleNotify(body: Record<string, string>) {
    const { merchant_id, order_id, payhere_amount, payhere_currency, status_code, md5sig, payment_id } = body;
    const expected = md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + md5(this.secret));
    if (this.devMode || merchant_id !== this.merchantId || md5sig !== expected) {
      this.log.warn(`Rejected notify for order ${order_id}: bad signature`);
      return;
    }
    const status =
      status_code === '2' ? PaymentStatus.PAID
      : status_code === '-1' ? PaymentStatus.CANCELLED
      : status_code === '0' ? PaymentStatus.PENDING
      : PaymentStatus.FAILED;
    await this.complete(order_id, status, payment_id);
  }

  /** Development only: simulate a successful payment when PayHere keys are not set. */
  async devConfirm(userId: string, orderId: string) {
    if (!this.devMode) throw new BadRequestException('Not available when PayHere is configured');
    const p = await this.payments.findOne({ where: { orderId }, relations: { company: true } });
    if (!p || p.company!.ownerId !== userId) throw new NotFoundException();
    await this.complete(orderId, PaymentStatus.PAID, 'DEV');
    return { ok: true };
  }

  private async complete(orderId: string, status: PaymentStatus, ref?: string) {
    const payment = await this.payments.findOneBy({ orderId });
    if (!payment || payment.status === PaymentStatus.PAID) return;
    await this.payments.update({ orderId }, { status, payhereRef: ref ?? null });
    if (status === PaymentStatus.PAID) {
      const job = await this.jobs.findOneBy({ id: payment.jobId });
      const base = job?.featuredUntil && job.featuredUntil > new Date() ? job.featuredUntil : new Date();
      const featuredUntil = new Date(base.getTime() + payment.days * 86_400_000);
      await this.jobs.update(payment.jobId, { featured: true, featuredUntil });
      const owner = (await this.payments.findOne({ where: { orderId }, relations: { company: { owner: true } } }))?.company?.owner;
      if (owner && job) {
        this.notify
          .send(owner.email, receiptEmail({
            lang: owner.language, site: this.config.get('FRONTEND_URL', 'http://localhost:3000'), name: owner.name, jobTitle: job.title,
            orderId, amount: Number(payment.amount), currency: payment.currency, days: payment.days, paidAt: new Date(), featuredUntil, ref,
          }))
          .catch(() => undefined);
      }
      this.log.log(`Order ${orderId} paid - job ${payment.jobId} featured for ${payment.days} days`);
    }
  }

  history(userId: string) {
    return this.payments.find({
      where: { company: { ownerId: userId } },
      relations: { job: true },
      select: { id: true, orderId: true, amount: true, currency: true, days: true, status: true, createdAt: true, job: { id: true, title: true } },
      order: { createdAt: 'DESC' },
    });
  }
}

@Controller('payments')
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  @Get('pricing')
  pricing() {
    assertFeaturedOn();
    return this.payments.pricing();
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Post('featured/:jobId')
  start(@CurrentUser() u: AuthUser, @Param('jobId') jobId: string) {
    assertFeaturedOn();
    return this.payments.startFeatured(u.sub, jobId);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Post(':orderId/dev-confirm')
  devConfirm(@CurrentUser() u: AuthUser, @Param('orderId') orderId: string) {
    assertFeaturedOn();
    return this.payments.devConfirm(u.sub, orderId);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Get('history')
  history(@CurrentUser() u: AuthUser) {
    return this.payments.history(u.sub);
  }

  @SkipThrottle()
  @Post('payhere/notify')
  @HttpCode(200)
  async notify(@Body() body: Record<string, string>) {
    await this.payments.handleNotify(body);
    return 'OK';
  }
}

@Module({ imports: [AlertsModule], controllers: [PaymentsController], providers: [PaymentsService] })
export class PaymentsModule {}
