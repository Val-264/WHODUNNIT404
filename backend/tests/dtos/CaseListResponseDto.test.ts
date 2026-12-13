import { describe, it, expect } from 'vitest';
import { CaseListResponseDTO } from '../../src/dtos/CaseListResponseDto';

describe('CaseListResponseDTO', () => {
    it('should map stories and attach activeGameId when present in active map', () => {
        const stories = [
            {
                _id: 'story1',
                title: 'Caso 1',
                summary: 'Resumen corto',
                intro_text: 'Texto largo',
                victim_name: 'Víctima 1',
            },
            {
                _id: 'story2',
                title: 'Caso 2',
                intro_text: 'Fallback a intro_text',
                victim_name: 'Víctima 2',
            },
        ];

        const activeMap = new Map<string, string>([['story1', 'session123']]);

        const result = CaseListResponseDTO.render(stories, activeMap);

        expect(result).toEqual([
            {
                id: 'story1',
                title: 'Caso 1',
                description: 'Resumen corto',
                victimName: 'Víctima 1',
                hasActiveGame: true,
                activeGameId: 'session123',
            },
            {
                id: 'story2',
                title: 'Caso 2',
                description: 'Fallback a intro_text',
                victimName: 'Víctima 2',
                hasActiveGame: false,
                activeGameId: undefined,
            },
        ]);
    });
});