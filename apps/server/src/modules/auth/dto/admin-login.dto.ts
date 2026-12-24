import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class AdminLoginDto {
	@ApiProperty({
		description: "Platform admin email address",
		example: "admin@example.com",
	})
	@IsEmail()
	@IsNotEmpty()
	email!: string;

	@ApiProperty({ description: "Platform admin password" })
	@IsString()
	@IsNotEmpty()
	password!: string;
}
