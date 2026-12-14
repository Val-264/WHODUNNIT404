import { describe, it, expect } from 'vitest';
import { StartGameDTO } from '../../src/dtos/StartGameDto';

describe('StartGameDTO', () => {
    const validStoryId = '6b0ef2f40a266ac620077c11';

    it('should return validation error when story_id is missing or not a valid ObjectId', () => {
        const [err1, dto1] = StartGameDTO.create({});
        expect(err1).toBe('Valid story_id (24 hex charcters) is required and must be a string');
        expect(dto1).toBeUndefined();

        const [err2] = StartGameDTO.create({ story_id: 'invalid-id' });
        expect(err2).toBe('Valid story_id (24 hex charcters) is required and must be a string');
    });

    it('should set isRestart to true when restart is truthy', () => {
        const [error, dto] = StartGameDTO.create({ story_id: validStoryId, restart: true });

        expect(error).toBeUndefined();
        expect(dto!.isRestart).toBe(true);
    });
  
    it('should create DTO with valid story_id and default isRestart to false', () => {
        const [error, dto] = StartGameDTO.create({ story_id: validStoryId });

        expect(error).toBeUndefined();
        expect(dto).toBeInstanceOf(StartGameDTO);
        expect(dto!.story_id).toBe(validStoryId);
        expect(dto!.isRestart).toBe(false);
    });
});