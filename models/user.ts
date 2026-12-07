export class User {
    constructor(
        public readonly id: string,
        public readonly createdAt: number,
        public readonly username: string | null = null,
        public readonly avatarKey: string | null = null,
        public readonly bannerKey: string | null = null,
        public readonly selectedDeckId: string | null = null,
    ) {}

    get isRegistrationComplete(): boolean {
        return this.username !== null;
    }
}

