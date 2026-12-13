import {describe, it, expect} from 'vitest';
import { RegisterPlayerDTO } from '../../src/dtos/RegisterPlayerDto';

describe('RegisterPlayerDTO testing', () => {
    const validPayload = {
        username: '     testUser ',
        email: ' TESTUSER@gmail.com     ',
        password: 'Password123',
        confirmPassword: 'Password123',
    };

    it('should throw when body is missing or not an object', ()=> {
        expect(() => RegisterPlayerDTO.create(null)).toThrow('Player data is required');
        expect(() => RegisterPlayerDTO.create('no an object')).toThrow('Player data is required');
    });

    it('should throw when username is missing, empty or not a string', ()=> {
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, username: ''})).toThrow('name is required');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, username: '     '})).toThrow('name is required');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, username: 1})).toThrow('name is required');
    });

    it('should throw when email is missing, not a string or invalid', ()=> {
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, email: ''})).toThrow('email is required');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, email: 1})).toThrow('email is required');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, email: 'invalid-email'})).toThrow('email is required');
    });

    it('should throw when password is missing, not a string or does not meet complexity requeriments', ()=> {
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, password: ''})).toThrow('Password must have at least 8 characters, an uppercase, a lowercase and a number');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, password: 1})).toThrow('Password must have at least 8 characters, an uppercase, a lowercase and a number');
        //      ----------- About complexity requeriments -----------
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, password: '1'})).toThrow('Password must have at least 8 characters, an uppercase, a lowercase and a number');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, password: 'Password'})).toThrow('Password must have at least 8 characters, an uppercase, a lowercase and a number');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, password: 'password'})).toThrow('Password must have at least 8 characters, an uppercase, a lowercase and a number');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, password: 'PASSWORD'})).toThrow('Password must have at least 8 characters, an uppercase, a lowercase and a number');
    });

    it('should throw when confirmPassword is missing, not a string or does not match password', ()=> {
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, confirmPassword: undefined})).toThrow('confirmPassword is required');
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, confirmPassword: 1})).toThrow('confirmPassword is required'); 
        expect(()=> RegisterPlayerDTO.create({ ...validPayload, confirmPassword: 'Password124'})).toThrow('Password do not match'); 
    }); 

    it ('should create a sanitazed DTO instance with trimmed username and lowercase email', async ()=> {
        const dto =RegisterPlayerDTO.create(validPayload);

        expect(dto).toBeInstanceOf(RegisterPlayerDTO);
        expect(dto.username).toBe('testUser');
        expect(dto.email).toBe('testuser@gmail.com');
        expect(dto.password).toBe('Password123');
    });
})