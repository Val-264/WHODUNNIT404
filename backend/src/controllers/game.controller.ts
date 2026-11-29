import type { Request, Response, NextFunction } from 'express';
import { GameService } from '../services/game.services';
import { StartGameDTO } from '../dtos/StartGameDto';
import { isValidObjectID } from '../utils/validators';
import { AccusationDTO } from '../dtos/AccusationDto';
import { SaveGameStateDTO } from '../dtos/SaveGameStateDto';

export class GameController {
    public static async getCases(req:Request, res: Response, next: NextFunction): Promise<void> {   
        try {
            const playerId = req.user?.id;
            if (!playerId) {
                res.status(401).json({success: false, message: 'Unauthorized'});
                return;
            }

            const cases = await GameService.getAvailableCases(playerId);
            res.status(200).json({success: true, data: cases});
        } catch (error) {
            next(error);
        }
    }

    /*Start/ restart game*/
    public static async startGame(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const playerId = req.user?.id;
            if (!playerId) {
                res.status(401).json({ success: false, message: 'Unauthorized' });
                return;
            }

            const [error, dto] = StartGameDTO.create(req.body);
            if (error) {
                res.status(400).json({ success: false, message: error });
                return;
            }

            const gameData = await GameService.startGame(playerId, dto!);
            res.status(201).json({ success: true, data: gameData });
        } catch (error) {
            const err = error as Error;
            if (err.message === 'STORY_NOT_FOUND') {
                res.status(404).json({ success: false, message: 'Story not found' });
                return;
            }

            if (err.message === 'INSUFFICIENT_GAME_DATA') {
                res.status(500).json({
                    success: false,
                    message: 'Database requires at least 9 suspects and 9 places',
                });
                return;
            }
            next(error);
        }
    }    

    public static async getGameById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const playerId = req.user?.id;
            const { gameId } = req.params;

            if (!playerId) {
                res.status(401).json({ success: false, message: 'Unauthorized' });
                return;
            }

            if (!gameId || typeof gameId !== 'string') {
                res.status(400).json({ success: false, message: 'Invalid or missing game ID' });
                return;
            }

            const gameData = await GameService.getGameById(gameId, playerId);
            res.status(200).json({ success: true, data: gameData });
        } catch (error) {
            const err = error as Error;
            if (err.message === 'GAME_NOT_FOUND') {
                res.status(404).json({ success: false, message: 'Game session not found' });
                return;
            }
            if (err.message === 'FORBIDDEN_ACCESS') {
                res.status(403).json({ success: false, message: 'Access denied to this game session' });
                return;
            }
            next(error);
        }
    }

    public static async interviewSuspect(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const playerId = req.user?.id;
            const { gameId, placeId } = req.params;

            if (!playerId) {
                res.status(401).json({ success: false, message: 'Unauthorized' });
                return;
            }

            if (
                !gameId || typeof gameId !== 'string' || !isValidObjectID(gameId) ||
                !placeId || typeof placeId !== 'string' || !isValidObjectID(placeId)
            ) {
                res.status(400).json({ success: false, message: 'Invalid game ID or place ID' });
                return;
            }

            const sceneData = await GameService.getSceneInterview(gameId, placeId, playerId);
            res.status(200).json({ success: true, data: sceneData });
        } catch (error) {
            const err = error as Error;
            if (err.message === 'GAME_NOT_FOUND' || err.message === 'PLACE_NOT_FOUND' || err.message === 'SUSPECT_NOT_FOUND') {
                res.status(404).json({ success: false, message: err.message });
                return;
            }
            if (err.message === 'FORBIDDEN_ACCESS') {
                res.status(403).json({ success: false, message: 'Access denied to this game session' });
                return;
            }
            if (err.message === 'DIALOGUE_NOT_FOUND' || err.message === 'SUSPECT_NOT_ASSIGNED') {
                res.status(500).json({ success: false, message: err.message });
                return;
            }
            next(error);
        }
    }

    public static async accuse(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const playerId = req.user?.id;
            const { gameId } = req.params;

            if (!playerId) {
                res.status(401).json({success:false, message: 'Unauthorized'});
                return;
            }

            if (!gameId || typeof gameId !== 'string' || !isValidObjectID(gameId)) {
                res.status(400).json({success:false, message: 'Invalid or missing game ID'});
                return;
            }

            const [error, dto] = AccusationDTO.create(req.body);
            if (error) {
                res.status(400).json({success: false, message: error});
                return;
            }

            const veredict = await GameService.sumbitAccusation(gameId, playerId, dto!);
            res.status(200).json({success: true, date: veredict});
        } catch (error) {
            const err = error as Error;

           if (err.message === 'GAME_NOT_FOUND') {
                res.status(404).json({ success: false, message: 'Game session not found' });
                return;
            }

            if (err.message === 'FORBIDDEN_ACCESS') {
                res.status(403).json({ success: false, message: 'Access denied to this game session' });
                return;
            }

            if (err.message === 'GAME_ALREADY_COMPLETED') {
                res.status(409).json({
                    success: false,
                    message: 'This game session has already been completed',
                });
                return;
            }

            if (err.message === 'INVALID_ACCUSATION_ENTITIES') {
                res.status(400).json({
                    success: false,
                    message: 'Suspect, weapon, or place does not exist',
                });
                return;
            }
            
            next(error);
        }
    }

    public static async saveState(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const playerId = req.user?.id;
            const { gameId } = req.params;

            if (!playerId) {
                res.status(401).json({success: false, message: 'Unauthorized'});
                return;
            }

            if (!gameId || typeof gameId !== 'string' || !isValidObjectID(gameId)) {
                res.status(400).json({success: false, message: 'Invalid or missing game ID'});
                return;
            }

            const [error, dto] = SaveGameStateDTO.create(req.body);
            if (error) {
                res.status(400).json({success: false, message: error});
                return;
            }

            const savedState = await GameService.saveGameState(gameId, playerId, dto!);
            res.status(200).json({success:true, data: savedState});
        } catch (error) {
            const err = error as Error;
            if (err.message === 'GAME_NOT_FOUND' || err.message === 'PLACE_NOT_FOUND') {
                res.status(404).json({ success: false, message: err.message });
                return;
            }
            if (err.message === 'FORBIDDEN_ACCESS') {
                res.status(403).json({ success: false, message: 'Access denied to this game session' });
                return;
            }
            if (err.message === 'GAME_ALREADY_COMPLETED') {
                res.status(409).json({
                    success: false,
                    message: 'Cannot modify a completed game session',
                });
                return;
            }
            next(error);
        }
    }
}