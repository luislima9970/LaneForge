export class User {
    constructor(
        public readonly id: string,
        public readonly createdAt: number,
        public readonly username: string | null = null,
    ) {}

    get isRegistrationComplete(): boolean {
        return this.username !== null;
    }
}

