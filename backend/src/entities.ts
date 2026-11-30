import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, OneToOne,
  PrimaryColumn, PrimaryGeneratedColumn, Relation, Unique, UpdateDateColumn,
} from 'typeorm';

// ---------- Enums ----------
export enum Role { SEEKER = 'SEEKER', EMPLOYER = 'EMPLOYER', ADMIN = 'ADMIN' }
export enum Lang { EN = 'EN', SI = 'SI', TA = 'TA' }
export enum JobType { FULL_TIME = 'FULL_TIME', PART_TIME = 'PART_TIME', CONTRACT = 'CONTRACT', INTERNSHIP = 'INTERNSHIP', TEMPORARY = 'TEMPORARY' }
export enum WorkMode { ONSITE = 'ONSITE', HYBRID = 'HYBRID', REMOTE = 'REMOTE' }
export enum JobStatus { PENDING = 'PENDING', APPROVED = 'APPROVED', REJECTED = 'REJECTED', CLOSED = 'CLOSED' }
export enum ApplicationStatus { SUBMITTED = 'SUBMITTED', VIEWED = 'VIEWED', SHORTLISTED = 'SHORTLISTED', REJECTED = 'REJECTED', HIRED = 'HIRED' }
export enum AlertChannel { EMAIL = 'EMAIL', SMS = 'SMS', WHATSAPP = 'WHATSAPP' }
export enum AlertFrequency { INSTANT = 'INSTANT', DAILY = 'DAILY' }
export enum PaymentStatus { PENDING = 'PENDING', PAID = 'PAID', FAILED = 'FAILED', CANCELLED = 'CANCELLED' }

// ---------- Entities ----------
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index({ unique: true }) @Column() email!: string;
  @Column({ type: 'varchar', nullable: true }) phone!: string | null;
  @Column({ select: false }) passwordHash!: string;
  @Column() name!: string;
  @Column({ type: 'enum', enum: Role, default: Role.SEEKER }) role!: Role;
  @Column({ type: 'enum', enum: Lang, default: Lang.EN }) language!: Lang;
  @Column({ default: true }) isActive!: boolean;
  /** Sessions (JWTs) issued before this time are rejected - set when the password changes. */
  @Column({ type: 'timestamptz', nullable: true }) passwordChangedAt!: Date | null;
  /** Proof of consent: when this user accepted the Terms of Use and Privacy Policy, and which version. */
  @Column({ type: 'timestamptz', nullable: true }) termsAcceptedAt!: Date | null;
  @Column({ type: 'varchar', length: 20, nullable: true }) termsVersion!: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;

  @OneToOne(() => SeekerProfile, (p) => p.user) profile?: Relation<SeekerProfile>;
  @OneToOne(() => Company, (c) => c.owner) company?: Relation<Company>;
}

@Entity('seeker_profiles')
export class SeekerProfile {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index({ unique: true }) @Column() userId!: string;
  @OneToOne(() => User, (u) => u.profile, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user?: Relation<User>;
  @Column({ type: 'varchar', nullable: true }) headline!: string | null;
  @Column({ type: 'text', nullable: true }) summary!: string | null;
  @Column({ type: 'varchar', nullable: true }) district!: string | null;
  @Column({ type: 'text', array: true, default: '{}' }) skills!: string[];
  @Column({ type: 'int', nullable: true }) experience!: number | null;
  @Column({ type: 'varchar', nullable: true }) cvUrl!: string | null;
  @Column({ type: 'varchar', nullable: true }) cvName!: string | null;
  @Column({ type: 'date', nullable: true }) availableFrom!: string | null;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index({ unique: true }) @Column() ownerId!: string;
  @OneToOne(() => User, (u) => u.company, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'ownerId' }) owner?: Relation<User>;
  @Column() name!: string;
  @Index({ unique: true }) @Column() slug!: string;
  @Column({ type: 'varchar', nullable: true }) logoUrl!: string | null;
  @Column({ type: 'varchar', nullable: true }) website!: string | null;
  @Column({ type: 'text', nullable: true }) about!: string | null;
  @Column({ type: 'varchar', nullable: true }) industry!: string | null;
  @Column({ type: 'varchar', nullable: true }) district!: string | null;
  @Column({ type: 'varchar', nullable: true }) size!: string | null;
  @Column({ default: false }) verified!: boolean;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @OneToMany(() => Job, (j) => j.company) jobs?: Relation<Job[]>;
}

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index({ unique: true }) @Column() slug!: string;
  @Column() nameEn!: string;
  @Column() nameSi!: string;
  @Column() nameTa!: string;
  @Column({ type: 'varchar', nullable: true }) icon!: string | null;
}

@Entity('jobs')
@Index(['status', 'expiresAt'])
export class Job {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() title!: string;
  @Column({ type: 'text' }) description!: string;
  @Column({ type: 'text', nullable: true }) requirements!: string | null;
  @Index() @Column() companyId!: string;
  @ManyToOne(() => Company, (c) => c.jobs, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'companyId' }) company?: Relation<Company>;
  @Index() @Column() categoryId!: string;
  @ManyToOne(() => Category) @JoinColumn({ name: 'categoryId' }) category?: Relation<Category>;
  @Index() @Column() district!: string;
  @Column({ type: 'varchar', nullable: true }) city!: string | null;
  @Column({ type: 'enum', enum: JobType, default: JobType.FULL_TIME }) type!: JobType;
  @Column({ type: 'enum', enum: WorkMode, default: WorkMode.ONSITE }) workMode!: WorkMode;
  @Column({ type: 'int', nullable: true }) salaryMin!: number | null;
  @Column({ type: 'int', nullable: true }) salaryMax!: number | null;
  @Column({ default: true }) showSalary!: boolean;
  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.PENDING }) status!: JobStatus;
  @Column({ type: 'varchar', nullable: true }) rejectReason!: string | null;
  @Column({ default: false }) featured!: boolean;
  @Column({ type: 'timestamptz', nullable: true }) featuredUntil!: Date | null;
  @Column({ default: 0 }) views!: number;
  @Column({ type: 'timestamptz' }) expiresAt!: Date;
  /** When an admin last approved or rejected this job (used by the daily report). */
  @Column({ type: 'timestamptz', nullable: true }) reviewedAt!: Date | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
  @OneToMany(() => Application, (a) => a.job) applications?: Relation<Application[]>;
}

@Entity('applications')
@Unique(['jobId', 'userId'])
export class Application {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index() @Column() jobId!: string;
  @ManyToOne(() => Job, (j) => j.applications, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'jobId' }) job?: Relation<Job>;
  @Index() @Column() userId!: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user?: Relation<User>;
  @Column({ type: 'text', nullable: true }) coverLetter!: string | null;
  @Column() cvUrl!: string;
  @Column({ type: 'varchar', nullable: true }) cvName!: string | null;
  @Column({ type: 'enum', enum: ApplicationStatus, default: ApplicationStatus.SUBMITTED }) status!: ApplicationStatus;
  @Column({ type: 'timestamptz', nullable: true }) interviewAt!: Date | null;
  @Column({ type: 'varchar', nullable: true }) interviewLocation!: string | null;
  @Column({ type: 'text', nullable: true }) interviewNote!: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('saved_jobs')
export class SavedJob {
  @PrimaryColumn() userId!: string;
  @PrimaryColumn() jobId!: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user?: Relation<User>;
  @ManyToOne(() => Job, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'jobId' }) job?: Relation<Job>;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

@Entity('job_alerts')
export class JobAlert {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index() @Column() userId!: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user?: Relation<User>;
  @Column({ type: 'varchar', nullable: true }) keywords!: string | null;
  @Column({ type: 'uuid', nullable: true }) categoryId!: string | null;
  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' }) @JoinColumn({ name: 'categoryId' }) category?: Relation<Category> | null;
  @Column({ type: 'varchar', nullable: true }) district!: string | null;
  @Column({ type: 'enum', enum: AlertChannel, array: true, default: [AlertChannel.EMAIL] }) channels!: AlertChannel[];
  @Column({ type: 'enum', enum: AlertFrequency, default: AlertFrequency.DAILY }) frequency!: AlertFrequency;
  /** Local Sri Lanka time (HH:mm, 30-minute steps) for the daily digest */
  @Column({ type: 'varchar', length: 5, default: '08:00' }) digestTime!: string;
  @Column({ default: true }) active!: boolean;
  @Column({ type: 'timestamptz', nullable: true }) lastSentAt!: Date | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index({ unique: true }) @Column() orderId!: string;
  @Column() jobId!: string;
  @ManyToOne(() => Job, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'jobId' }) job?: Relation<Job>;
  @Index() @Column() companyId!: string;
  @ManyToOne(() => Company, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'companyId' }) company?: Relation<Company>;
  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: { to: (v: number) => v, from: (v: string) => Number(v) } }) amount!: number;
  @Column({ default: 'LKR' }) currency!: string;
  @Column({ type: 'int' }) days!: number;
  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING }) status!: PaymentStatus;
  @Column({ type: 'varchar', nullable: true }) payhereRef!: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('password_resets')
export class PasswordReset {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Index() @Column() userId!: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user?: Relation<User>;
  /** SHA-256 of the token; the raw token only ever exists in the email link */
  @Index({ unique: true }) @Column() tokenHash!: string;
  @Column({ type: 'timestamptz' }) expiresAt!: Date;
  @Column({ type: 'timestamptz', nullable: true }) usedAt!: Date | null;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}

export enum InviteStatus { PENDING = 'PENDING', ACCEPTED = 'ACCEPTED', REVOKED = 'REVOKED' }

/**
 * An admin's invitation for a company to join. No account exists until the company opens the link,
 * picks its own password and accepts the Terms. "Expired" is a PENDING invite past expiresAt.
 */
@Entity('company_invites')
export class CompanyInvite {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ length: 120 }) companyName!: string;
  @Column({ type: 'varchar', length: 80, nullable: true }) contactName!: string | null;
  @Index() @Column() email!: string;
  @Column({ type: 'enum', enum: Lang, default: Lang.EN }) language!: Lang;
  /** Optional personal line from the admin, shown in the email. */
  @Column({ type: 'varchar', length: 500, nullable: true }) note!: string | null;
  /** Mark the company verified when it joins, so its jobs skip review. */
  @Column({ default: false }) autoVerify!: boolean;
  /** SHA-256 of the token; the raw token only exists in the email link. */
  @Index({ unique: true }) @Column() tokenHash!: string;
  @Column({ type: 'timestamptz' }) expiresAt!: Date;
  @Index() @Column({ type: 'enum', enum: InviteStatus, default: InviteStatus.PENDING }) status!: InviteStatus;
  @Column({ type: 'uuid', nullable: true }) invitedById!: string | null;
  @ManyToOne(() => User, { onDelete: 'SET NULL' }) @JoinColumn({ name: 'invitedById' }) invitedBy?: Relation<User>;
  @Column({ type: 'uuid', nullable: true }) acceptedUserId!: string | null;
  @Column({ type: 'timestamptz', nullable: true }) acceptedAt!: Date | null;
  @Column({ type: 'int', default: 1 }) sendCount!: number;
  @Column({ type: 'timestamptz' }) lastSentAt!: Date;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}

export const ENTITIES = [CompanyInvite, PasswordReset, User, SeekerProfile, Company, Category, Job, Application, SavedJob, JobAlert, Payment];
