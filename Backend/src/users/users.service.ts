import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entity/user.entity';
import { AiConfig } from './entity/ai-config.entity';
import { encrypt } from '../utils/encryption';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(AiConfig) private readonly aiConfigRepository: Repository<AiConfig>,
  ) {}

  async getUsers() {
    return this.userRepository.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User #${id} not found`);
    }
    return user;
  }

  async updateAiConfig(
    id: number,
    config: {
      aiProvider: string;
      aiApiKey?: string;
      aiBaseUrl?: string;
      aiModel?: string;
    },
  ): Promise<User> {
    const user = await this.findOne(id);
    user.aiProvider = config.aiProvider;
    
    // Only encrypt and update if a new key is sent (and not the masked placeholder)
    if (config.aiApiKey !== undefined) {
      if (config.aiApiKey.trim() === '') {
        user.aiApiKey = undefined;
      } else if (!config.aiApiKey.includes('••••')) {
        user.aiApiKey = encrypt(config.aiApiKey);
      }
    }
    
    user.aiBaseUrl = config.aiBaseUrl || undefined;
    user.aiModel = config.aiModel || undefined;
    
    return this.userRepository.save(user);
  }

  async createUser(email: string, name: string, password: string) {
    const user = await this.userRepository.findOne({ where: { email } });
    if (user) {
      throw new Error('User with this email already exists');
    }
    const newUser = this.userRepository.create({ email, name, password });
    return this.userRepository.save(newUser);
  }

  async getAiConfigs(userId: number): Promise<AiConfig[]> {
    return this.aiConfigRepository.find({
      where: { user: { id: userId } },
      order: { createdAt: 'ASC' },
    });
  }

  async createAiConfig(
    userId: number,
    config: {
      name: string;
      aiProvider: string;
      aiApiKey?: string;
      aiBaseUrl?: string;
      aiModel?: string;
      isActive?: boolean;
    },
  ): Promise<AiConfig> {
    const user = await this.findOne(userId);
    const encryptedKey = config.aiApiKey ? encrypt(config.aiApiKey) : undefined;

    // If active, deactivate others
    if (config.isActive) {
      await this.aiConfigRepository.update(
        { user: { id: userId } },
        { isActive: false },
      );
    }

    const newConfig = this.aiConfigRepository.create({
      name: config.name,
      aiProvider: config.aiProvider,
      aiApiKey: encryptedKey,
      aiBaseUrl: config.aiBaseUrl || undefined,
      aiModel: config.aiModel || undefined,
      isActive: config.isActive ?? false,
      user,
    });

    return this.aiConfigRepository.save(newConfig);
  }

  async activateAiConfig(configId: number, userId: number): Promise<AiConfig | null> {
    if (configId === 0) {
      await this.aiConfigRepository.update(
        { user: { id: userId } },
        { isActive: false },
      );
      return null;
    }

    const config = await this.aiConfigRepository.findOne({
      where: { id: configId, user: { id: userId } },
    });
    if (!config) {
      throw new NotFoundException(`AI Configuration #${configId} not found`);
    }

    await this.aiConfigRepository.update(
      { user: { id: userId } },
      { isActive: false },
    );

    config.isActive = true;
    return this.aiConfigRepository.save(config);
  }

  async deleteAiConfig(configId: number, userId: number): Promise<{ success: boolean }> {
    const config = await this.aiConfigRepository.findOne({
      where: { id: configId, user: { id: userId } },
    });
    if (!config) {
      throw new NotFoundException(`AI Configuration #${configId} not found`);
    }

    await this.aiConfigRepository.remove(config);
    return { success: true };
  }

  async updateProfile(
    userId: number,
    config: {
      name?: string;
      dietaryPreference?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ): Promise<User> {
    const user = await this.findOne(userId);

    if (config.name !== undefined) {
      user.name = config.name;
    }

    if (config.dietaryPreference !== undefined) {
      user.dietaryPreference = config.dietaryPreference || undefined;
    }

    if (config.currentPassword && config.newPassword) {
      const match = await bcrypt.compare(config.currentPassword, user.password);
      if (!match) {
        throw new BadRequestException('Incorrect current password.');
      }
      user.password = await bcrypt.hash(config.newPassword, 10);
    }

    return this.userRepository.save(user);
  }
}
