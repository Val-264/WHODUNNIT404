import { describe, it, expect } from "vitest";
import { LoginPlayerDTO } from "../../src/dtos/LoginPlayerDto";

describe('LoginPlayerDTO testing', ()=> {
    it('should return error when payload is missing or not an object', () => {
        const [error, dto] = LoginPlayerDTO.create(null as any);
        expect(error).toBe('Player credentials are required');
        expect(dto).toBeUndefined();
    });

    it('should return error when identifier or password is empty', () => {
        expect(LoginPlayerDTO.create({ identifier: '   ', password: 'Password123' })[0]).toBe('Invalid credentials');
        expect(LoginPlayerDTO.create({ identifier: 'userTest', password: '   ' })[0]).toBe('Invalid credentials');
    });

    it('should create DTO with lowercase email and return isEmail() = true', ()=> {
        const [error, dto] = LoginPlayerDTO.create({
            identifier: '   USERTEST@gmail.com  ',
            password: 'Password123'
        });

        expect(error).toBeUndefined();
        expect(dto).toBeInstanceOf(LoginPlayerDTO);
        expect(dto!.identifier).toBe('usertest@gmail.com');
        expect(dto?.isEmail()).toBe(true);
    });

    it('should preserve username casing (trimmed) and return isEmail() = false', () => {
        const [error, dto] = LoginPlayerDTO.create({
        identifier: '  userTest  ',
        password: 'Password123',
        });

        expect(error).toBeUndefined();
        expect(dto!.identifier).toBe('userTest');
        expect(dto!.isEmail()).toBe(false);
    });
});