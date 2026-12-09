export interface IUserResponse{
    readonly _id: string;
    readonly email: string;
    readonly username: string;
    readonly firstName?: string;
    readonly lastName?: string;
    readonly fullname?: string;
    readonly avatar?: string;
    readonly coverImage: string;
    readonly gender?: string;
    readonly isDeleted?: boolean;
    readonly createdAt: string;
    readonly updatedAt: string;
}