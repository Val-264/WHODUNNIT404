import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { verifyToken } from '../../src/middlewares/auth.middleware';
import { RevokedToken } from '../../src/models/RevokedToken';
import { Player } from '../../src/models/Player';

describe('verifyToken Middleware testing', ()=> {
    let req: Partial<Request> & { user?: any};
    let res: Partial<Response>;
    let next: NextFunction;

    beforeEach(() => {
        vi.restoreAllMocks();
        process.env.JWT_SECRET = 'test_secret';
        req = { cookies: {}};
        res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
        };
        next = vi.fn();
    });

    it('should return 401 when no token cookie is provided', async () => {
        await verifyToken(req as Request, res as Response, next);
        expect(res.json).toHaveBeenCalledWith({ message: 'Unauthorized: No token provided' });
    });

    it('should return 500 when JWT_SECRET is missing in environment', async () => {
        delete process.env.JWT_SECRET;
        req.cookies = { token: 'some.jwt.token' };

        await verifyToken(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ message: 'Server configuration error: JWT_SECRET missing' });
    });

    it('should return 401 when token is in RevokedToken blacklist', async () => {
        req.cookies = { token: 'revoked.jwt.token' };
        vi.spyOn(RevokedToken, 'exists').mockResolvedValue({ _id: '1' } as any);

        await verifyToken(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: 'Unauthorized: Session has been closed' });
    });

    it('should return 401 when decoded payload has no id or player does not exist in DB', async () => {
        req.cookies = { token: 'valid.jwt.token' };
        vi.spyOn(RevokedToken, 'exists').mockResolvedValue(null);
        vi.spyOn(jwt, 'verify').mockReturnValue({ id: '6b0ef2f40a266ac620077cdb' } as never);
        vi.spyOn(Player, 'exists').mockResolvedValue(null);

        await verifyToken(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: 'Unauthorized: Player session invalid' });
    });

    it('should return 401 with expired message when jwt.verify throws TokenExpiredError', async () => {
        req.cookies = { token: 'expired.jwt.token' };
        vi.spyOn(RevokedToken, 'exists').mockResolvedValue(null);
        vi.spyOn(jwt, 'verify').mockImplementation(() => {
            throw new jwt.TokenExpiredError('jwt expired', new Date());
        });

        await verifyToken(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: 'Unauthorized: Session expired' });
    });

    it('should return 401 with invalid token message on generic verification errors', async () => {
        req.cookies = { token: 'malformed.token' };
        vi.spyOn(RevokedToken, 'exists').mockResolvedValue(null);
        vi.spyOn(jwt, 'verify').mockImplementation(() => {
        throw new Error('invalid signature');
        });

        await verifyToken(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: 'Unauthorized: Invalid token' });
    });

    it('should attach decoded user to req.user and call next() when token and player are valid', async () => {
        const decodedPayload = { id: '6b0ef2f40a266ac620077cdb', username: 'testUser' };
        req.cookies = { token: 'valid.jwt.token' };
        vi.spyOn(RevokedToken, 'exists').mockResolvedValue(null);
        vi.spyOn(jwt, 'verify').mockReturnValue(decodedPayload as never);
        vi.spyOn(Player, 'exists').mockResolvedValue({ _id: decodedPayload.id } as any);

        await verifyToken(req as Request, res as Response, next);

        expect(req.user).toEqual(decodedPayload);
        expect(next).toHaveBeenCalled();
    });
});