import { Module } from "@nestjs/common";
import { InboxModule } from "./inbox/inbox.module";
import { MessageModule } from "./message/message.module";

@Module({
	imports: [MessageModule, InboxModule],
})
export class ConversationModule {}
