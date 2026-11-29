import { isValidObjectID } from "../utils/validators";

export class SaveGameStateDTO {
    private constructor (
        public readonly current_place_id?: string | null,
        public readonly board_state?: Record<string, any>
    ) {}

    public static create(body: Record<string, any>): [string?, SaveGameStateDTO?] {
        if (!body || typeof body !== 'object') {
            return ['Request body is required'];
        }

        const { current_place_id, board_state } = body;
        
        if (current_place_id === undefined && board_state === undefined) {
            return ['At least current_place_id or board_state must be provided'];
        }

        if (current_place_id !== undefined && current_place_id !== null) {
            if (typeof current_place_id !== 'string' || !isValidObjectID(current_place_id)) {
                return ['Invalid current_place_id format'];
            }
        }

        if (board_state !== undefined) {
            if (typeof board_state !== 'object' || board_state === null || Array.isArray(board_state)) {
                return ['board_state must be a valid JSON object'];
            }
        }

        return [undefined, new SaveGameStateDTO(current_place_id, board_state)];
    }
}