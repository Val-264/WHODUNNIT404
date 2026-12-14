import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { GameService } from '../../src/services/game.services';
import { StartGameDTO } from '../../src/dtos/StartGameDto';
import { isValidObjectID } from '../../src/utils/validators';
import { AccusationDTO } from '../../src/dtos/AccusationDto';
import { SaveGameStateDTO } from '../../src/dtos/SaveGameStateDto';
import { GameController } from '../../src/controllers/game.controller';
import { title } from 'node:process';

describe('GameController testing', ()=> {
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    const validPlayerId = '6b0ef2f40a266ac620077cdb';
    const validGameId = '6b0ef2f40a266ac620077cdc';
    const validPlaceId = '6b0ef2f40a266ac620077cdd';

    beforeEach(()=> {
        req = {
        user: { id: validPlayerId } as any,
        params: {},
        body: {},
        };
        res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        };
        next = vi.fn();
    });

    describe('getCases testing', ()=> {
        it ('should retrun 401 when user is not authentcated', async ()=> {
            req.user =undefined; 
            
            await GameController.getCases(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it ('should return 200 witch available cases', async ()=> {
            const mockCases = [{id: '1', title: 'Caso 1'}];
            vi.spyOn(GameService, 'getAvailableCases').mockResolvedValue(mockCases as any);

            await GameController.getCases(req as Request, res as Response, next);

            expect(GameService.getAvailableCases).toHaveBeenCalledWith(validPlayerId);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({success: true, data: mockCases});
        });

        it('should call next(error) on unexpected errors', async () => {
            const error = new Error('Unexpected error');
            vi.spyOn(GameService, 'getAvailableCases').mockRejectedValue(error);

            await GameController.getCases(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('startGame testing', ()=> {
        it ('should retrun 401 when user is not authentcated', async ()=> {
            req.user = undefined; 
            
            await GameController.startGame(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 400 when StartGameDTO validation fails', async () => {
            vi.spyOn(StartGameDTO, 'create').mockReturnValue(['Story ID is required', undefined]);

            await GameController.startGame(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Story ID is required' });
        });


        it ('should retrun 201 and game data when starting a game succeds', async ()=> {
            const mockGame = {gameId: validGameId};
            vi.spyOn(StartGameDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'startGame').mockResolvedValue(mockGame as any);

            await GameController.startGame(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({ success: true, data: mockGame })
        });

        it('should return 404 when story is not found', async () => {
            vi.spyOn(StartGameDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'startGame').mockRejectedValue(new Error('STORY_NOT_FOUND'));

            await GameController.startGame(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Story not found' });
        });

        it('should return 500 when database has insufficient game data', async () => {
            vi.spyOn(StartGameDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'startGame').mockRejectedValue(new Error('INSUFFICIENT_GAME_DATA'));

            await GameController.startGame(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'Database requires at least 9 suspects and 9 places',});
        });
    });

    describe('getGameById testing', () => {
        it('should return 401 when user is not authenticated', async () => {
            req.user = undefined;
            req.params = { gameId: validGameId };

            await GameController.getGameById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 400 when gameId is missing or invalid', async () => {
            req.params = {};

            await GameController.getGameById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid or missing game ID' });
        });
        
        it('should return 200 with game details for the owner', async () => {
            req.params = { gameId: validGameId };
            const mockGameDetails = { id: validGameId, zones: [], weapons: [] };
            vi.spyOn(GameService, 'getGameById').mockResolvedValue(mockGameDetails as any);

            await GameController.getGameById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ success: true, data: mockGameDetails });
        });

        it('should return 404 when game session is not found', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(GameService, 'getGameById').mockRejectedValue(new Error('GAME_NOT_FOUND'));

            await GameController.getGameById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Game session not found' });
        });

        it('should return 403 when player does not own the session (IDOR)', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(GameService, 'getGameById').mockRejectedValue(new Error('FORBIDDEN_ACCESS'));

            await GameController.getGameById(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'Access denied to this game session'});
        });

        it('should call next(error) on unexpected errors', async () => {
            req.params = { gameId: validGameId };
            const error = new Error('Unexpected error');
            vi.spyOn(GameService, 'getGameById').mockRejectedValue(error);

            await GameController.getGameById(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('interviewSuspect', () => {
        it('should return 401 when user is not authenticated', async () => {
            req.user = undefined;
            req.params = { gameId: validGameId, placeId: validPlaceId };

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Unauthorized' });
        });

        it('should return 400 when gameId or placeId is not a valid ObjectId', async () => {
            req.params = { gameId: 'invalid-id', placeId: validPlaceId };

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'Invalid game ID or place ID'});
        });

        it('should return 200 with interview scene data', async () => {
            req.params = { gameId: validGameId, placeId: validPlaceId };
            const mockScene = { dialogue: 'Yo estuve en el hotel.' };
            vi.spyOn(GameService, 'getSceneInterview').mockResolvedValue(mockScene as any);

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ success: true, data: mockScene });
        });

        it('should return 404 when game, place, or suspect is not found', async () => {
            req.params = { gameId: validGameId, placeId: validPlaceId };
            vi.spyOn(GameService, 'getSceneInterview').mockRejectedValue(new Error('PLACE_NOT_FOUND'));

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'PLACE_NOT_FOUND'});
        });

        it('should return 403 when player does not own the game session', async () => {
            req.params = { gameId: validGameId, placeId: validPlaceId };
            vi.spyOn(GameService, 'getSceneInterview').mockRejectedValue(new Error('FORBIDDEN_ACCESS'));

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'Access denied to this game session'});
        });

        it('should return 500 when dialogue is missing or suspect is not assigned', async () => {
            req.params = { gameId: validGameId, placeId: validPlaceId };
            vi.spyOn(GameService, 'getSceneInterview').mockRejectedValue(new Error('DIALOGUE_NOT_FOUND'));

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({success: false, message: 'DIALOGUE_NOT_FOUND'});
        });

        it('should call next(error) on unexpected errors', async () => {
            req.params = { gameId: validGameId, placeId: validPlaceId };
            const unexpectedError = new Error('Unexpected error');
            vi.spyOn(GameService, 'getSceneInterview').mockRejectedValue(unexpectedError);

            await GameController.interviewSuspect(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(unexpectedError);
        });
    });

    describe('accuse testing', () => {
        it('should return 401 when user is not authenticated', async () => {
            req.user = undefined;
            req.params = { gameId: validGameId };

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 400 when gameId is not a valid ObjectId', async () => {
            req.params = { gameId: 'invalid-id' };

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid or missing game ID' });
        });

        it('should return 400 when AccusationDTO validation fails', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(AccusationDTO, 'create').mockReturnValue(['Invalid accusation payload', undefined]);

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid accusation payload' });
        });

        it('should return 200 and verdict on valid accusation', async () => {
            req.params = { gameId: validGameId };
            const mockVerdict = { won: true, status: 'WON' };
            vi.spyOn(AccusationDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'submitAccusation').mockResolvedValue(mockVerdict as any);

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ success: true, data: mockVerdict });
        });

        it('should return 404 when game session is not found', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(AccusationDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'submitAccusation').mockRejectedValue(new Error('GAME_NOT_FOUND'));

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should return 403 when player does not own the session', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(AccusationDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'submitAccusation').mockRejectedValue(new Error('FORBIDDEN_ACCESS'));

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(403);
        });

        it('should return 409 when game session is already completed', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(AccusationDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'submitAccusation').mockRejectedValue(new Error('GAME_ALREADY_COMPLETED'));

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(409);
        });

        it('should return 400 when accusation entities do not exist', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(AccusationDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'submitAccusation').mockRejectedValue(new Error('INVALID_ACCUSATION_ENTITIES'));

            await GameController.accuse(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                success: false,
                message: 'Suspect, weapon, or place does not exist',
            });
        });

        it('should call next(error) on unexpected errors', async () => {
            req.params = { gameId: validGameId };
            const error = new Error('Unexpected error');
            vi.spyOn(AccusationDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'submitAccusation').mockRejectedValue(error);

            await GameController.accuse(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('saveState testing', () => {
        it('should return 401 when user is not authenticated', async () => {
            req.user = undefined;
            req.params = { gameId: validGameId };

            await GameController.saveState(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(401);
        });

        it('should return 400 when gameId is not a valid ObjectId', async () => {
            req.params = { gameId: 'invalid-id' };

            await GameController.saveState(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid or missing game ID' });
        });

        it('should return 400 when SaveGameStateDTO validation fails', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(SaveGameStateDTO, 'create').mockReturnValue(['Invalid state payload', undefined]);

            await GameController.saveState(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid state payload' });
        });

        it('should return 200 with saved state on valid update', async () => {
            req.params = { gameId: validGameId };
            const mockSaved = { currentPlaceId: validPlaceId, boardState: {} };
            vi.spyOn(SaveGameStateDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'saveGameState').mockResolvedValue(mockSaved as any);

            await GameController.saveState(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ success: true, data: mockSaved });
        });

        it('should return 403 when trying to save state of another player session', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(SaveGameStateDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'saveGameState').mockRejectedValue(new Error('FORBIDDEN_ACCESS'));

            await GameController.saveState(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(403);
        });

        it('should return 409 when trying to modify a completed game', async () => {
            req.params = { gameId: validGameId };
            vi.spyOn(SaveGameStateDTO, 'create').mockReturnValue([undefined, {} as any]);
            vi.spyOn(GameService, 'saveGameState').mockRejectedValue(
            new Error('GAME_ALREADY_COMPLETED')
        );

        await GameController.saveState(req as Request, res as Response, next);

        expect(res.status).toHaveBeenCalledWith(409);
        });
    });
}); 