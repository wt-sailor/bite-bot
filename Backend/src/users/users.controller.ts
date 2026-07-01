import { Controller, Get, Patch, Post, Delete, Body, UseGuards, Request, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { decrypt } from '../utils/encryption';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getUsers() {
    return this.usersService.getUsers();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@Request() req: any) {
    const user = await this.usersService.findOne(req.user.userId);
    const { password, aiApiKey, ...result } = user;
    
    let maskedKey = '';
    if (aiApiKey) {
      const decrypted = decrypt(aiApiKey);
      if (decrypted) {
        maskedKey = decrypted.length <= 8 
          ? '••••••••' 
          : `${decrypted.slice(0, 4)}••••${decrypted.slice(-4)}`;
      }
    }

    return {
      ...result,
      aiApiKey: maskedKey,
    };
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile (alternative /my endpoint)' })
  async getProfileMy(@Request() req: any) {
    return this.getProfile(req);
  }

  @Patch('ai-config')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user AI config settings' })
  async updateAiConfig(
    @Request() req: any,
    @Body() body: {
      aiProvider: string;
      aiApiKey?: string;
      aiBaseUrl?: string;
      aiModel?: string;
    },
  ) {
    const user = await this.usersService.updateAiConfig(req.user.userId, body);
    const { password, aiApiKey, ...result } = user;
    
    let maskedKey = '';
    if (aiApiKey) {
      const decrypted = decrypt(aiApiKey);
      if (decrypted) {
        maskedKey = decrypted.length <= 8 
          ? '••••••••' 
          : `${decrypted.slice(0, 4)}••••${decrypted.slice(-4)}`;
      }
    }

    return {
      ...result,
      aiApiKey: maskedKey,
    };
  }

  @Get('ai-configs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all user saved AI configurations' })
  async getAiConfigs(@Request() req: any) {
    const configs = await this.usersService.getAiConfigs(req.user.userId);
    return configs.map((c) => {
      const { aiApiKey, ...res } = c;
      let maskedKey = '';
      if (aiApiKey) {
        const decrypted = decrypt(aiApiKey);
        if (decrypted) {
          maskedKey = decrypted.length <= 8
            ? '••••••••'
            : `${decrypted.slice(0, 4)}••••${decrypted.slice(-4)}`;
        }
      }
      return {
        ...res,
        aiApiKey: maskedKey,
      };
    });
  }

  @Post('ai-configs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new AI configuration' })
  async createAiConfig(
    @Request() req: any,
    @Body() body: {
      name: string;
      aiProvider: string;
      aiApiKey?: string;
      aiBaseUrl?: string;
      aiModel?: string;
      isActive?: boolean;
    },
  ) {
    const config = await this.usersService.createAiConfig(req.user.userId, body);
    const { aiApiKey, ...res } = config;
    return {
      ...res,
      aiApiKey: config.aiApiKey ? '••••••••' : '',
    };
  }

  @Patch('ai-configs/:id/activate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate a specific AI configuration' })
  async activateAiConfig(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const config = await this.usersService.activateAiConfig(id, req.user.userId);
    if (!config) {
      return { id: 0, name: 'System Default', isActive: true };
    }
    const { aiApiKey, ...res } = config;
    return {
      ...res,
      aiApiKey: config.aiApiKey ? '••••••••' : '',
    };
  }

  @Delete('ai-configs/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a specific AI configuration' })
  async deleteAiConfig(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.deleteAiConfig(id, req.user.userId);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user profile settings' })
  async updateProfile(
    @Request() req: any,
    @Body() body: {
      name?: string;
      dietaryPreference?: string;
      currentPassword?: string;
      newPassword?: string;
    },
  ) {
    const user = await this.usersService.updateProfile(req.user.userId, body);
    const { password, aiApiKey, ...result } = user;
    return result;
  }
}
