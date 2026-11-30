import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum CampaignStatus {
  BORRADOR = 'borrador',
  ENVIANDO = 'enviando',
  ENVIADA = 'enviada',
}

@Entity('campaigns')
export class Campaign {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  subject: string;

  @Column({ name: 'body_html', type: 'text' })
  bodyHtml: string;

  @Column({ type: 'varchar', default: CampaignStatus.BORRADOR })
  status: CampaignStatus;

  @Column({ name: 'segment_id', type: 'uuid', nullable: true })
  segmentId: string | null;

  @Column({ name: 'tag_ids', type: 'jsonb', nullable: true })
  tagIds: string[] | null;

  @Column({ name: 'template_id', type: 'int', nullable: true })
  templateId: number | null;

  @Column({ type: 'jsonb', default: {} })
  stats: Record<string, number>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}