import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export interface SegmentRules {
  statusIds?: number[];
  sources?: string[];
  tagIds?: string[];
}

@Entity('segments')
export class Segment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'jsonb', default: {} })
  rules: SegmentRules;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}