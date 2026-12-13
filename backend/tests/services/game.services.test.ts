import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameService } from '../../src/services/game.services';
import { Story } from '../../src/models/Story';
import { Suspect } from '../../src/models/Suspect';
import { Place } from '../../src/models/Place';
import { Weapon } from '../../src/models/Weapon';
import { GameSession } from '../../src/models/GameSession';
import { Dialogue } from '../../src/models/Dialogue';
import { CaseListResponseDTO } from '../../src/dtos/CaseListResponseDto';

describe('GameService testing', () => {
    const playerId = '6b0ef2f40a266ac620077cdb';
    const otherPlayerId = '6b0ef2f40a266ac620077c99';
    const storyId = '6b0ef2f40a266ac620077c11';
    const gameId = '6b0ef2f40a266ac620077cdc';

    const mockSuspects = Array.from({ length: 9 }, (_, i) => ({
        _id: `6b0ef2f40a266ac620077a0${i}`,
        suspect_name: `Suspect ${i}`,
        bio: `Bio ${i}`,
        img_url: `img${i}.png`,
    }));

    const placeNames = ['Teatro', 'Cantina', 'Biblioteca', 'Hotel', 'Plaza', 'Salón de baile', 'Farmacia', 'Café', 'Fachada del banco'];

    const mockPlaces = placeNames.map((name, i) => ({
        _id: `6b0ef2f40a266ac620077b0${i}`,
        id: `6b0ef2f40a266ac620077b0${i}`,
        place_name: name,
        zone_info: `Info ${name}`,
        image_url: `${name}.png`,
    }));

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe('getAvailableCases testing', () => {
        it('should map active sessions and render CaseListResponseDTO', async () => {
            const mockStories = [{ _id: storyId, title: 'Caso 1' }];
            const mockSessions = [{ _id: gameId, story_id: storyId }];

            vi.spyOn(Story, 'find').mockReturnValue({ limit: vi.fn().mockResolvedValue(mockStories) } as any);
            vi.spyOn(GameSession, 'find').mockResolvedValue(mockSessions as any);
            const renderSpy = vi.spyOn(CaseListResponseDTO, 'render').mockReturnValue(['rendered'] as any);

            const result = await GameService.getAvailableCases(playerId);

            expect(renderSpy).toHaveBeenCalled();
            expect(result).toEqual(['rendered']);
        });
    });

    describe('startGame testing', () => {
        const mockStory = {
        _id: storyId,
        title: 'Crimen en el Teatro',
        victim_name: 'Víctima',
        intro_text: 'Introducción',
        fixed_weapon_id: '6b0ef2f40a266ac620077d01',
        };

        it('should throw STORY_NOT_FOUND when story does not exist', async () => {
            vi.spyOn(Story, 'findById').mockResolvedValue(null);

            await expect(
                GameService.startGame(playerId, { story_id: storyId, isRestart: false } as any)
            ).rejects.toThrow('STORY_NOT_FOUND');
        });

        it('should return existing IN_PROGRESS session when isRestart is false', async () => {
            const existingSession = { _id: gameId, status: 'IN_PROGRESS', createdAt: new Date() };
            vi.spyOn(Story, 'findById').mockResolvedValue(mockStory as any);
            vi.spyOn(GameSession, 'findOne').mockResolvedValue(existingSession as any);

            const result = await GameService.startGame(playerId, { story_id: storyId, isRestart: false } as any);

            expect(result.gameId).toBe(gameId);
            expect(result.caseFile.title).toBe('Crimen en el Teatro');
        });

        it('should throw INSUFFICIENT_GAME_DATA if fewer than 9 suspects or places exist', async () => {
            vi.spyOn(Story, 'findById').mockResolvedValue(mockStory as any);
            vi.spyOn(GameSession, 'updateMany').mockResolvedValue({} as any);
            vi.spyOn(Suspect, 'find').mockResolvedValue([mockSuspects[0]!] as any);
            vi.spyOn(Place, 'find').mockResolvedValue(mockPlaces as any);

            await expect(
                GameService.startGame(playerId, { story_id: storyId, isRestart: true } as any)
            ).rejects.toThrow('INSUFFICIENT_GAME_DATA');
        });

        it('should abandon previous session on restart and create a new 9-suspect session', async () => {
            vi.spyOn(Story, 'findById').mockResolvedValue(mockStory as any);
            const updateSpy = vi.spyOn(GameSession, 'updateMany').mockResolvedValue({} as any);
            vi.spyOn(Suspect, 'find').mockResolvedValue(mockSuspects as any);
            vi.spyOn(Place, 'find').mockResolvedValue(mockPlaces as any);
            const saveSpy = vi.spyOn(GameSession.prototype, 'save').mockResolvedValue({} as any);

            const result = await GameService.startGame(playerId, { story_id: storyId, isRestart: true } as any);

            expect(updateSpy).toHaveBeenCalled();
            expect(saveSpy).toHaveBeenCalled();
            expect(result.status).toBe('IN_PROGRESS');
            });
    });

    describe('getGameById testing', () => {
        it('should throw GAME_NOT_FOUND if session does not exist', async () => {
            const pop2 = vi.fn().mockResolvedValue(null);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);

            await expect(GameService.getGameById(gameId, playerId)).rejects.toThrow('GAME_NOT_FOUND');
        });

        it('should throw FORBIDDEN_ACCESS when player_id does not match', async () => {
            const mockSession = { player_id: otherPlayerId };
            const pop2 = vi.fn().mockResolvedValue(mockSession);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);

            await expect(GameService.getGameById(gameId, playerId)).rejects.toThrow('FORBIDDEN_ACCESS');
        });

        it('should return ordered 9 zones and weapons for the session owner', async () => {
            const mockSession = {
                _id: gameId,
                player_id: playerId,
                status: 'IN_PROGRESS',
                story_id: { title: 'Caso 1', victim_name: 'Víctima', intro_text: 'Texto' },
                suspect_locations: [
                    { place_id: mockPlaces[0]!._id, suspect_id: mockSuspects[0]! },
                ],
                current_place_id: null,
                board_state: {},
            };
            const pop2 = vi.fn().mockResolvedValue(mockSession);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);

            vi.spyOn(Place, 'find').mockResolvedValue(mockPlaces as any);
            vi.spyOn(Weapon, 'find').mockReturnValue({
                select: vi.fn().mockResolvedValue([{ _id: 'w1', weapon_name: 'Cuchillo', img_url: 'w.png' }]),
            } as any);

            const result = await GameService.getGameById(gameId, playerId);

            expect(result.zones).toHaveLength(9);
            expect(result.zones[0]!.name).toBe('Teatro');
            expect(result.zones[4]!.name).toBe('Plaza');
            expect(result.weapons).toHaveLength(1);
        });

        it('should throw INSUFFICIENT_GAME_DATA when places < 9', async () => {
            const mockSession = {
                _id: gameId,
                player_id: playerId,
                story_id: { title: 'Caso 1' },
                suspect_locations: [],
            };
            const pop2 = vi.fn().mockResolvedValue(mockSession);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);
            vi.spyOn(Place, 'find').mockResolvedValue([mockPlaces[0]!] as any);
            vi.spyOn(Weapon, 'find').mockReturnValue({ select: vi.fn().mockResolvedValue([]) } as any);

            await expect(GameService.getGameById(gameId, playerId)).rejects.toThrow('INSUFFICIENT_GAME_DATA');
        });
    });

    describe('getSceneInterview testing', () => {
        const buildSessionWithAssignments = (guiltyId: string) => ({
            _id: gameId,
            player_id: playerId,
            story_id: storyId,
            solution: {
                guilty_suspect_id: guiltyId,
                crime_scene_id: mockPlaces[8]!._id,
            },
            suspect_locations: mockSuspects.map((s, idx) => ({
            suspect_id: s,
            place_id: mockPlaces[idx]!,
            })),
            save: vi.fn().mockResolvedValue(true),
        });

        it('should throw FORBIDDEN_ACCESS when session belongs to another player', async () => {
            const mockSession = { player_id: otherPlayerId };
            const pop2 = vi.fn().mockResolvedValue(mockSession);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);

            await expect(
                GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId)
            ).rejects.toThrow('FORBIDDEN_ACCESS');
        });

        it('should return innocent lines + extra witness/location clue when suspect is innocent', async () => {
            const mockSession = buildSessionWithAssignments(mockSuspects[8]!._id);
            const pop2 = vi.fn().mockResolvedValue(mockSession);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);

            vi.spyOn(Place, 'findById').mockResolvedValue(mockPlaces[0]! as any);
            vi.spyOn(Suspect, 'findById').mockResolvedValue(mockSuspects[0]! as any);
            vi.spyOn(Dialogue, 'findOne').mockResolvedValue({
                innocent_lines: ['Línea inocente 1', 'Línea inocente 2'],
                guilty_lines: ['Línea culpable 1', 'Línea culpable 2'],
            } as any);

            const result = await GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId);

            expect(result.dialogue).toHaveLength(3);
            expect(result.dialogue[0]).toBe('Línea inocente 1');
            expect(mockSession.save).toHaveBeenCalled();
        });

        it('should return guilty lines + lie about another suspect when suspect is guilty', async () => {
            const mockSession = buildSessionWithAssignments(mockSuspects[0]!._id);
            const pop2 = vi.fn().mockResolvedValue(mockSession);
            const pop1 = vi.fn().mockReturnValue({ populate: pop2 });
            vi.spyOn(GameSession, 'findById').mockReturnValue({ populate: pop1 } as any);

            vi.spyOn(Place, 'findById').mockResolvedValue(mockPlaces[0]! as any);
            vi.spyOn(Suspect, 'findById').mockResolvedValue(mockSuspects[0]! as any);
            vi.spyOn(Dialogue, 'findOne').mockResolvedValue({
                innocent_lines: ['Inocente 1'],
                guilty_lines: ['Culpable 1', 'Culpable 2'],
            } as any);

            const result = await GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId);

            expect(result.dialogue).toHaveLength(3);
            expect(result.dialogue[2]).toContain('Si busca respuestas, yo mismo vi a');
        });

        it('should throw GAME_NOT_FOUND when gameId does not exist on DB', async () => {
            const popNull = vi.fn().mockResolvedValue(null);
            vi.spyOn(GameSession, 'findById').mockReturnValueOnce({
                populate: vi.fn().mockReturnValue({ populate: popNull }),
            } as any);
            await expect(GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId)).rejects.toThrow('GAME_NOT_FOUND');
        });

        it('should throw PLACE_NOT_FOUND, SUSPECT_NOT_ASSIGNED, SUSPECT_NOT_FOUND and DIALOGUE_NOT_FOUND when data is missing', async () => {
            const baseSession = {
                _id: gameId,
                player_id: playerId,
                story_id: storyId,
                solution: { guilty_suspect_id: mockSuspects[8]!._id, crime_scene_id: mockPlaces[8]!._id },
                suspect_locations: [{ suspect_id: mockSuspects[0]!, place_id: mockPlaces[0]! }],
            };
            const mockFindSession = () =>
                vi.spyOn(GameSession, 'findById').mockReturnValueOnce({
                populate: vi.fn().mockReturnValue({ populate: vi.fn().mockResolvedValue(baseSession) }),
            } as any);

            mockFindSession();
            vi.spyOn(Place, 'findById').mockResolvedValueOnce(null);
            await expect(GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId)).rejects.toThrow('PLACE_NOT_FOUND');

            mockFindSession();
            vi.spyOn(Place, 'findById').mockResolvedValueOnce(mockPlaces[1]! as any);
            await expect(GameService.getSceneInterview(gameId, mockPlaces[1]!._id, playerId)).rejects.toThrow('SUSPECT_NOT_ASSIGNED');

            mockFindSession();
            vi.spyOn(Place, 'findById').mockResolvedValueOnce(mockPlaces[0]! as any);
            vi.spyOn(Suspect, 'findById').mockResolvedValueOnce(null);
            await expect(GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId)).rejects.toThrow('SUSPECT_NOT_FOUND');

            mockFindSession();
            vi.spyOn(Place, 'findById').mockResolvedValueOnce(mockPlaces[0]! as any);
            vi.spyOn(Suspect, 'findById').mockResolvedValueOnce(mockSuspects[0]! as any);
            vi.spyOn(Dialogue, 'findOne').mockResolvedValueOnce(null);
            await expect(GameService.getSceneInterview(gameId, mockPlaces[0]!._id, playerId)).rejects.toThrow('DIALOGUE_NOT_FOUND');
        });

        it('getSceneInterview should give witness clue when innocent suspect ID ends with odd char code', async () => {
            // mockSuspects[1]._id ends in '1' (charCode 49 -> odd -> witness branch)
            const mockSession = {
                _id: gameId,
                player_id: playerId,
                story_id: storyId,
                solution: { guilty_suspect_id: mockSuspects[8]!._id, crime_scene_id: mockPlaces[8]!._id },
                suspect_locations: mockSuspects.map((s, idx) => ({ suspect_id: s, place_id: mockPlaces[idx]! })),
                save: vi.fn().mockResolvedValue(true),
            };
            vi.spyOn(GameSession, 'findById').mockReturnValue({
                populate: vi.fn().mockReturnValue({ populate: vi.fn().mockResolvedValue(mockSession) }),
            } as any);
            vi.spyOn(Place, 'findById').mockResolvedValue(mockPlaces[1]! as any);
            vi.spyOn(Suspect, 'findById').mockResolvedValue(mockSuspects[1]! as any);
            vi.spyOn(Dialogue, 'findOne').mockResolvedValue({
                innocent_lines: ['Inocente 1'],
                guilty_lines: ['Culpable 1'],
            } as any);

            const result = await GameService.getSceneInterview(gameId, mockPlaces[1]!._id, playerId);
            expect(result.dialogue[1]).toContain('Si le sirve de algo, vi a');
        });
    });

    describe('submitAccusation testing', () => {
        const accusationDto = {
            suspect_id: mockSuspects[0]!._id,
            weapon_id: 'w1',
            place_id: mockPlaces[0]!._id,
        } as any;

        it('should throw GAME_ALREADY_COMPLETED if status is not IN_PROGRESS', async () => {
            vi.spyOn(GameSession, 'findById').mockResolvedValue({
                player_id: playerId,
                status: 'SOLVED',
            } as any);

            await expect(
                GameService.submitAccusation(gameId, playerId, accusationDto)
            ).rejects.toThrow('GAME_ALREADY_COMPLETED');
        });

        it('should throw INVALID_ACCUSATION_ENTITIES if any ID does not exist in DB', async () => {
            vi.spyOn(GameSession, 'findById').mockResolvedValue({
                player_id: playerId,
                status: 'IN_PROGRESS',
            } as any);
            vi.spyOn(Suspect, 'exists').mockResolvedValue({ _id: accusationDto.suspect_id } as any);
            vi.spyOn(Weapon, 'exists').mockResolvedValue(null);
            vi.spyOn(Place, 'exists').mockResolvedValue({ _id: accusationDto.place_id } as any);

            await expect(
                GameService.submitAccusation(gameId, playerId, accusationDto)
            ).rejects.toThrow('INVALID_ACCUSATION_ENTITIES');
        });

        it('should mark session as SOLVED without revealing solution when accusation is correct', async () => {
            const mockSession = {
                _id: gameId,
                player_id: playerId,
                status: 'IN_PROGRESS',
                solution: {
                    guilty_suspect_id: accusationDto.suspect_id,
                    weapon_id: accusationDto.weapon_id,
                    crime_scene_id: accusationDto.place_id,
                },
                save: vi.fn().mockResolvedValue(true),
            };
            vi.spyOn(GameSession, 'findById').mockResolvedValue(mockSession as any);
            vi.spyOn(Suspect, 'exists').mockResolvedValue({ _id: '1' } as any);
            vi.spyOn(Weapon, 'exists').mockResolvedValue({ _id: '1' } as any);
            vi.spyOn(Place, 'exists').mockResolvedValue({ _id: '1' } as any);

            const result = await GameService.submitAccusation(gameId, playerId, accusationDto);

            expect(result.status).toBe('SOLVED');
            expect((result as any).solution).toBeUndefined();
            expect(mockSession.save).toHaveBeenCalled();
        });

        it('should mark session as FAILED and return the true solution when accusation is wrong', async () => {
            const mockSession = {
                id: gameId,
                player_id: playerId,
                status: 'IN_PROGRESS',
                solution: {
                    guilty_suspect_id: mockSuspects[1]!._id,
                    weapon_id: 'w_real',
                    crime_scene_id: mockPlaces[1]!._id,
                },
                save: vi.fn().mockResolvedValue(true),
            };
            vi.spyOn(GameSession, 'findById').mockResolvedValue(mockSession as any);
            vi.spyOn(Suspect, 'exists').mockResolvedValue({ _id: '1' } as any);
            vi.spyOn(Weapon, 'exists').mockResolvedValue({ _id: '1' } as any);
            vi.spyOn(Place, 'exists').mockResolvedValue({ _id: '1' } as any);

            vi.spyOn(Suspect, 'findById').mockReturnValue({
                select: vi.fn().mockResolvedValue(mockSuspects[1]!),
            } as any);
            vi.spyOn(Weapon, 'findById').mockReturnValue({
                select: vi.fn().mockResolvedValue({ _id: 'w_real', weapon_name: 'Veneno', img_url: 'v.png' }),
            } as any);
            vi.spyOn(Place, 'findById').mockReturnValue({
                select: vi.fn().mockResolvedValue(mockPlaces[1]!),
            } as any);

            const result = await GameService.submitAccusation(gameId, playerId, accusationDto);

            expect(result.status).toBe('FAILED');
            expect(result.solution?.suspect?.name).toBe('Suspect 1');
            expect(result.solution?.weapon?.name).toBe('Veneno');
            expect(result.solution?.place?.name).toBe('Cantina');
        });
    });

    describe('saveGameState testing', () => {
        it('should throw PLACE_NOT_FOUND if current_place_id does not exist in DB', async () => {
            vi.spyOn(GameSession, 'findById').mockResolvedValue({
                player_id: playerId,
                status: 'IN_PROGRESS',
            } as any);
            vi.spyOn(Place, 'exists').mockResolvedValue(null);

            await expect(
                GameService.saveGameState(gameId, playerId, { current_place_id: 'nonexistent' } as any)
            ).rejects.toThrow('PLACE_NOT_FOUND');
        });

        it('should update current_place_id, call markModified on board_state, and save', async () => {
            const mockSession = {
                _id: gameId,
                player_id: playerId,
                status: 'IN_PROGRESS',
                current_place_id: null,
                board_state: {},
                markModified: vi.fn(),
                save: vi.fn().mockResolvedValue(true),
            };
            vi.spyOn(GameSession, 'findById').mockResolvedValue(mockSession as any);
            vi.spyOn(Place, 'exists').mockResolvedValue({ _id: mockPlaces[2]!._id } as any);

            const newBoard = { suspects: { [mockSuspects[0]!._id]: 'eliminated' } };
            const result = await GameService.saveGameState(gameId, playerId, {
                current_place_id: mockPlaces[2]!._id,
                board_state: newBoard,
            } as any);

            expect(mockSession.markModified).toHaveBeenCalledWith('board_state');
            expect(mockSession.save).toHaveBeenCalled();
            expect(result.currentPlaceId).toBe(mockPlaces[2]!._id);
            expect(result.boardState).toEqual(newBoard);
        });

        it('should cover GAME_NOT_FOUND when the game session does not exists on DB', async () => {
            vi.spyOn(GameSession, 'findById').mockResolvedValueOnce(null);
            await expect(GameService.saveGameState(gameId, playerId, {} as any)).rejects.toThrow('GAME_NOT_FOUND');
        });

        it('should cover FORBIDDEN_ACCESS when a player attempt to modify the game of another player', async () => {
            vi.spyOn(GameSession, 'findById').mockResolvedValueOnce({ player_id: otherPlayerId } as any);
            await expect(GameService.saveGameState(gameId, playerId, {} as any)).rejects.toThrow('FORBIDDEN_ACCESS');
        });

        it('should cover GAME_ALREADY_COMPLETED when game session is already completed and a player tries to save changes', async () => {
            vi.spyOn(GameSession, 'findById').mockResolvedValueOnce({
                player_id: playerId,
                status: 'SOLVED',
            } as any);
            await expect(GameService.saveGameState(gameId, playerId, {} as any)).rejects.toThrow('GAME_ALREADY_COMPLETED');
        });

        it('should cover null place', async () => {
            const activeSession = {
                _id: gameId,
                player_id: playerId,
                status: 'IN_PROGRESS',
                current_place_id: mockPlaces[0]!._id,
                board_state: {},
                save: vi.fn().mockResolvedValue(true),
            };
            vi.spyOn(GameSession, 'findById').mockResolvedValueOnce(activeSession as any);
            const res = await GameService.saveGameState(gameId, playerId, { current_place_id: null } as any);
            expect(res.currentPlaceId).toBeNull();
        });
    });
});