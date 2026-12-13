import { describe, it, expect } from 'vitest';
import { ProfileResponseDTO } from '../../src/dtos/ProfileResponseDto';

describe('ProfileResponseDTO', () => {
    it('should format player profile and game session history including fallback title', () => {
        const completedDate = new Date('2026-12-01T10:00:00Z');
        const mockPlayer = {
            _id: '6b0ef2f40a266ac620077cdb',
            username: 'sherlock',
            email: 'sherlock@baker.st',
            profileImg: '',
        } as any;

        const mockSessions = [
            {
                story_id: { title: 'Fragancia a muerte' },
                status: 'SOLVED',
                completed_at: completedDate,
            },
            {
                story_id: null,
                status: 'IN_PROGRESS',
                completed_at: undefined,
            },
        ] as any;

        const dto = ProfileResponseDTO.create(mockPlayer, mockSessions);

        expect(dto).toBeInstanceOf(ProfileResponseDTO);
        expect(dto.id).toBe('6b0ef2f40a266ac620077cdb');
        expect(dto.username).toBe('sherlock');
        expect(dto.profileImg).toBe('');
        expect(dto.history).toEqual([
            {
                caseTitle: 'Fragancia a muerte',
                status: 'SOLVED',
                completedAt: completedDate,
            },
            {
                caseTitle: 'Unknown Case',
                status: 'IN_PROGRESS',
                completedAt: undefined,
            },
        ]);
    });
});