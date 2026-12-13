import { describe, it, expect } from 'vitest';
import { SaveGameStateDTO } from '../../src/dtos/SaveGameStateDto';

describe('SaveGameStateDTO', () => {
    const validPlaceId = '6b0ef2f40a266ac620077b01';
    const validItemId = '6b0ef2f40a266ac620077a01';

    it('should allow current_place_id to be null', () => {
        const [error, dto] = SaveGameStateDTO.create({ current_place_id: null });
        expect(error).toBeUndefined();
        expect(dto!.current_place_id).toBeNull();
    });

    it('should return error when body is missing or neither field is provided', () => {
        expect(SaveGameStateDTO.create(null as any)[0]).toBe('Request body is required');
        expect(SaveGameStateDTO.create({})[0]).toBe('At least current_place_id or board_state must be provided');
    });

    it('should return error when current_place_id has invalid ObjectId format', () => {
        const [error] = SaveGameStateDTO.create({ current_place_id: 'invalid-id' });
        expect(error).toBe('Invalid current_place_id format');
    });

    it('should return error when board_state is not a plain object', () => {
        expect(SaveGameStateDTO.create({ board_state: ['array'] })[0]).toBe('board_state must be a valid JSON object');
        expect(SaveGameStateDTO.create({ board_state: null })[0]).toBe('board_state must be a valid JSON object');
    });

    it('should return error when board_state exceeds 4096 bytes or 30 entries', () => {
        const oversizedBoard: Record<string, string> = {};
        for (let i = 0; i < 150; i++) {
            oversizedBoard[`6b0ef2f40a266ac620077${i.toString().padStart(3, '0')}`] = 'investigation';
        }
        expect(SaveGameStateDTO.create({ board_state: oversizedBoard })[0]).toBe(
            'board_state exceeds maximum allowed size'
        );

        const tooManyEntries: Record<string, string> = {};
        for (let i = 0; i < 31; i++) {
            tooManyEntries[`6b0ef2f40a266ac620077a${i.toString().padStart(2, '0')}`] = 'discarded';
        }
        expect(SaveGameStateDTO.create({ board_state: tooManyEntries })[0]).toBe(
            'board_state cannot contain more than 30 entries'
        );
    });

    it('should return error when board_state contains invalid ObjectId keys or invalid zone statuses', () => {
        expect(SaveGameStateDTO.create({ board_state: { 'bad-key': 'investigation' } })[0]).toBe(
            'Invalid item ID in board_state: bad-key'
        );

        const [statusError] = SaveGameStateDTO.create({
            board_state: { [validItemId]: 'invalid_status' },
        });
        expect(statusError).toContain(`Invalid status "invalid_status" for item ${validItemId}`);
    });

    it('should create DTO when valid current_place_id and board_state are provided', () => {
        const [error, dto] = SaveGameStateDTO.create({
            current_place_id: validPlaceId,
            board_state: { [validItemId]: 'investigation' },
        });

        expect(error).toBeUndefined();
        expect(dto).toBeInstanceOf(SaveGameStateDTO);
        expect(dto!.current_place_id).toBe(validPlaceId);
        expect(dto!.board_state).toEqual({ [validItemId]: 'investigation' });
    });
});