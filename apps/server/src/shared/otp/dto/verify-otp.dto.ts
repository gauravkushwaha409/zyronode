import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsString, Length } from "class-validator";

export class VerifyOtpDto {
	@ApiProperty({ description: "Email address", example: "john@example.com" })
	@IsEmail()
	email!: string;

	@ApiProperty({
		description: "6-digit OTP code",
		example: "123456",
		minLength: 6,
		maxLength: 6,
	})
	@IsString()
	@Length(6, 6)
	code!: string;
}
