import { isValidObjectID } from "../utils/validators";

const ALLOWED_BOARD_STATUSES = new Set(['investigation', 'discarded', 'accusation']);
const MAX_BOARD_ENTRIES = 30;
const MAX_BOARD_PAYLOAD_BYTES = 4096; // 4 KB máximo

export type BoardZoneStatus = 'investigation' | 'discarded' | 'accusation';

export class SaveGameStateDTO {
    private constructor(
        public readonly current_place_id?: string | null,
        public readonly board_state?: Record<string, BoardZoneStatus>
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

            // Limit the total size of the serialized JSON
            if (Buffer.byteLength(JSON.stringify(board_state), 'utf8') > MAX_BOARD_PAYLOAD_BYTES) {
                return ['board_state exceeds maximum allowed size'];
            }

            // Limit the maximum number of keys (the board has 24 elements)
            const entries = Object.entries(board_state);
            if (entries.length > MAX_BOARD_ENTRIES) {
                return [`board_state cannot contain more than ${MAX_BOARD_ENTRIES} entries`];
            }

            // Validate that each key is a valid ObjectId and its value is one of the 3 permitted states.
            for (const [itemId, zoneStatus] of entries) {
                if (!isValidObjectID(itemId)) {
                    return [`Invalid item ID in board_state: ${itemId}`];
                }
                if (typeof zoneStatus !== 'string' || !ALLOWED_BOARD_STATUSES.has(zoneStatus)) {
                    return [
                        `Invalid status "${zoneStatus}" for item ${itemId}. Allowed values: investigation, discarded, accusation`,
                    ];
                }
            }
        }

        return [
            undefined,
            new SaveGameStateDTO(
                current_place_id,
                board_state as Record<string, BoardZoneStatus> | undefined
            ),
        ];
    }
}