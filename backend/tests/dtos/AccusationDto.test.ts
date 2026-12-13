import { describe, it, expect } from 'vitest';
import { AccusationDTO } from '../../src/dtos/AccusationDto';

describe('AccusationDTO', () => {
    const validBody = {
        suspect_id: '6b0ef2f40a266ac620077a01',
        weapon_id: '6b0ef2f40a266ac620077d01',
        place_id: '6b0ef2f40a266ac620077b01',
    };

    it('should return error when body is missing', () => {
        const [error] = AccusationDTO.create(null as any);
        expect(error).toBe('Request body is required');
    });

    it('should return error when any required field is missing or not a string', () => {
        const [error] = AccusationDTO.create({ suspect_id: validBody.suspect_id, weapon_id: 123 });
        expect(error).toBe('Accusation must contain exactly 1 suspect_id, 1 weapon_id and 1 place_id');
    });

    it('should return error when any ID has invalid ObjectId format', () => {
        const [error] = AccusationDTO.create({ ...validBody, place_id: 'not-an-object-id' });
        expect(error).toBe('Invalid ID format for suspect_id, weapon_id, or place_id');
    });

    it('should create DTO when all 3 ObjectIds are valid', () => {
        const [error, dto] = AccusationDTO.create(validBody);

        expect(error).toBeUndefined();
        expect(dto).toBeInstanceOf(AccusationDTO);
        expect(dto).toMatchObject(validBody);
    });
});