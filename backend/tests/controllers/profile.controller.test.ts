import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from "express";
import { ProfileService } from "../../src/services/profile.service";
import { ProfileController } from "../../src/controllers/profile.controller";

describe ('ProfileController testing', ()=> {
    let req: Partial<Request>
    let res: Partial<Response>
    let next: NextFunction;

    beforeEach(() => {
        req = { user: { id: '6b0ef2f40a266ac620077cdb' } as any };
        res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
        }; 
        next = vi.fn();
    });

    describe('getProfile testing', ()=> {
        it ('should return 401 when req.user.id is missing', async ()=> {
            req.user = undefined; 
            await ProfileController.getProfile(req as Request, res as Response, next );

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'Unauthorized: Missing user payload'});
        });

        it ('should return 200 and user profile data when player exists', async ()=> {
            const mockProfile = { username: 'testUser', email: 'testUser@gmail.com' }
            vi.spyOn(ProfileService, 'serve_profile').mockResolvedValue(mockProfile as any);
            
            await ProfileController.getProfile(req as Request, res as Response, next);
            
            expect(ProfileService.serve_profile).toHaveBeenCalledWith('6b0ef2f40a266ac620077cdb');
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                success: true,
                data: mockProfile,
            });
        });

        it ('should return 404 when PlayerService throws PLAYER_NOT_FOUND', async ()=> {
            vi.spyOn(ProfileService, 'serve_profile').mockRejectedValue(new Error('PLAYER_NOT_FOUND'));

            await ProfileController.getProfile(req as Request, res as Response, next);

            expect(res.status).toHaveBeenLastCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'Player not found'});
        });

        it ('should call next(error) on unexpected errors', async ()=>{
            const dbError = new Error('Unexpected error');
            vi.spyOn(ProfileService, 'serve_profile').mockRejectedValue(dbError);

            await ProfileController.getProfile(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(dbError);
        });
    });
})