import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/auth.services';
import { Player } from '../../src/models/Player';
import { RevokedToken } from '../../src/models/RevokedToken';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

describe('AuthService testing', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe('register testing', () => {
        const validDto = {
            username: 'testUser',
            email: 'testuser@gmail.com',
            password: 'Password123',
        } as any;

        it('should throw EMAIL_ALREADY_EXISTS if email is registered', async () => {
            vi.spyOn(Player, 'findOne').mockResolvedValueOnce({ email: validDto.email } as any);

          await expect(AuthService.register(validDto)).rejects.toThrow('EMAIL_ALREADY_EXISTS');
        });

        it('should throw USER_ALREADY_EXISTS if username is taken', async () => {
            vi.spyOn(Player, 'findOne')
                .mockResolvedValueOnce(null)
                .mockResolvedValueOnce({ username: validDto.username } as any);

            await expect(AuthService.register(validDto)).rejects.toThrow('USER_ALREADY_EXISTS');
        });

        it('should save new player and return sanitized data without password', async () => {
            vi.spyOn(Player, 'findOne').mockResolvedValue(null);
            const saveSpy = vi.spyOn(Player.prototype, 'save').mockResolvedValue({} as any);

            const result = await AuthService.register(validDto);

            expect(saveSpy).toHaveBeenCalled();
            expect(result).toMatchObject({
                username: 'testUser',
                email: 'testuser@gmail.com',
            });
            expect((result as any).password).toBeUndefined();
        });
    });

    describe('login testing', () => {
        const emailDto = {
            identifier: 'testuser@gmail.com',
            password: 'Password123',
            isEmail: () => true,
        } as any;

        const usernameDto = {
            identifier: 'testUser',
            password: 'Password123',
            isEmail: () => false,
        } as any;

        it('should throw INVALID_CREDENTIALS if player does not exist', async () => {
            const selectMock = vi.fn().mockResolvedValue(null);
            vi.spyOn(Player, 'findOne').mockReturnValue({ select: selectMock } as any);

            await expect(AuthService.login(emailDto)).rejects.toThrow('INVALID_CREDENTIALS');
        });

        it('should throw INVALID_CREDENTIALS if password does not match', async () => {
            const mockPlayer = { _id: '123', password: 'hashed_password' };
            const selectMock = vi.fn().mockResolvedValue(mockPlayer);
            vi.spyOn(Player, 'findOne').mockReturnValue({ select: selectMock } as any);
            vi.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

            await expect(AuthService.login(emailDto)).rejects.toThrow('INVALID_CREDENTIALS');
        });

        it('should return signed JWT token when logging in with username and valid password', async () => {
            const mockPlayer = {
                _id: '123',
                username: 'testUser',
                email: 'testuser@gmail.com',
                password: 'hashed_password',
            };
            const selectMock = vi.fn().mockResolvedValue(mockPlayer);
            vi.spyOn(Player, 'findOne').mockReturnValue({ select: selectMock } as any);
            vi.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
            vi.spyOn(jwt, 'sign').mockReturnValue('mocked.jwt.token' as never);

            const token = await AuthService.login(usernameDto);

            expect(Player.findOne).toHaveBeenCalledWith({ username: 'testUser' });
            expect(token).toBe('mocked.jwt.token');
        });
    });

    describe('logout testing', () => {
        it('should store token in RevokedToken using JWT exp timestamp when present', async () => {
            const expSeconds = Math.floor(Date.now() / 1000) + 3600;
            vi.spyOn(jwt, 'decode').mockReturnValue({ exp: expSeconds } as any);
            const updateSpy = vi.spyOn(RevokedToken, 'updateOne').mockResolvedValue({} as any);

            await AuthService.logout('valid.jwt.token');

            expect(updateSpy).toHaveBeenCalledWith(
                { token: 'valid.jwt.token' },
                {
                    $setOnInsert: {
                    token: 'valid.jwt.token',
                    expiresAt: new Date(expSeconds * 1000),
                    },
                },
                { upsert: true }
            );
        });

        it('should fallback to 24h expiration when decoded token has no exp', async () => {
            vi.spyOn(jwt, 'decode').mockReturnValue(null);
            const updateSpy = vi.spyOn(RevokedToken, 'updateOne').mockResolvedValue({} as any);

            await AuthService.logout('opaque.token');

            expect(updateSpy).toHaveBeenCalledWith(
                { token: 'opaque.token' },
                {
                    $setOnInsert: {
                    token: 'opaque.token',
                    expiresAt: expect.any(Date),
                },
                },
                { upsert: true }
            );
        });
    });
});