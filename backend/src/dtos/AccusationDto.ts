import { isValidObjectID } from "../utils/validators";

export class AccusationDTO {
    private constructor(
        public readonly suspect_id: string,
        public readonly weapon_id: string,
        public readonly place_id: string
    ) {}

    public static create(body: Record<string, any>): [string?, AccusationDTO?] {
        if (!body || typeof body !== 'object') {
            return ['Request body is required'];
        }

        const { suspect_id, weapon_id, place_id } = body;

        if (
            typeof suspect_id !== 'string' ||
            typeof weapon_id  !== 'string' ||
            typeof place_id   !== 'string'
        ) {
            return ['Accusation must contain exactly 1 suspect_id, 1 weapon_id and 1 place_id'];
        }

        if (
            !isValidObjectID(suspect_id) ||
            !isValidObjectID(weapon_id) ||
            !isValidObjectID(place_id)
        ) {
            return ['Invalid ID format for suspect_id, weapon_id, or place_id'];
        }

        return [undefined, new AccusationDTO(suspect_id, weapon_id, place_id)];
        
    }
}
