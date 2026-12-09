import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class CreateRefreshTokenDto {
    @ApiProperty({
        example :'hashToken'
    })
    @IsNotEmpty()
    @IsString()
    readonly hashToken :string

    @ApiProperty({
        example : '2023-03-27T00:43:20.532Z'
    })
    @IsString()
    @IsNotEmpty()
    readonly expiresTime :Date

    @ApiProperty({
        example :'admin1310@gmail.com'
    })
    @IsNotEmpty()
    @IsString()
    @IsEmail()
    readonly email :string

    @ApiProperty({
        example :'userId'
    })
    @IsNotEmpty()
    @IsString()
    readonly userId :string

    @ApiProperty({
        example :'iv'
    })
    @IsNotEmpty()
    @IsString()
    readonly iv :string

    @ApiProperty({
        example :'salt'
    })
    @IsNotEmpty()
    @IsString()
    readonly salt :string
    
}