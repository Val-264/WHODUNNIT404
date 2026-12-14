import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProfileService } from '../../src/services/profile.service';
import { Player } from '../../src/models/Player';
import { GameSession } from '../../src/models/GameSession';
import { ProfileResponseDTO } from '../../src/dtos/ProfileResponseDto';

describe('ProfileService testing', () => {
    const validPlayerId = '6b0baed364ce5489eb3e2401';

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe('serve_profile testing', () => {
        it('should throw PLAYER_NOT_FOUND when player does not exist', async () => {
            vi.spyOn(Player, 'findById').mockResolvedValue(null);

            await expect(ProfileService.serve_profile(validPlayerId)).rejects.toThrow('PLAYER_NOT_FOUND');
        });

        it('should fetch player sessions and return ProfileResponseDTO', async () => {
            const mockPlayer = { _id: validPlayerId, username: 'testUser', email: 'testUser@gmail.com' };
            const mockSessions = [{ _id: 's1', status: 'SOLVED' }];
            const mockDtoResponse = { username: 'sherlock', history: mockSessions };

            vi.spyOn(Player, 'findById').mockResolvedValue(mockPlayer as any);

            const sortMock = vi.fn().mockResolvedValue(mockSessions);
            const populateMock = vi.fn().mockReturnValue({ sort: sortMock });
            vi.spyOn(GameSession, 'find').mockReturnValue({ populate: populateMock } as any);

            vi.spyOn(ProfileResponseDTO, 'create').mockReturnValue(mockDtoResponse as any);

            const result = await ProfileService.serve_profile(validPlayerId);

            expect(Player.findById).toHaveBeenCalledWith(validPlayerId);
            expect(GameSession.find).toHaveBeenCalledWith({player_id: validPlayerId, status: { $in: ['IN_PROGRESS', 'SOLVED', 'FAILED', 'ABANDONED'] }});
            expect(populateMock).toHaveBeenCalledWith('story_id', 'title');
            expect(sortMock).toHaveBeenCalledWith({ started_at: -1 });
            expect(ProfileResponseDTO.create).toHaveBeenCalledWith(mockPlayer, mockSessions);
            expect(result).toEqual(mockDtoResponse);
        });
    });
});