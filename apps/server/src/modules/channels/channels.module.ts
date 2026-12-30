import { Module } from "@nestjs/common";
import { OrganizationAccessModule } from "../../common/organization-access/organization-access.module";
import { EncryptionModule } from "../../infrastructure/encryption/encryption.module";
import { ChannelsController } from "./channels.controller";
import { ChannelsService } from "./channels.service";
import { FacebookController } from "./facebook/facebook.controller";
import { FacebookGraphClient } from "./facebook/facebook-graph.client";
import { FacebookLoginService } from "./facebook/facebook-login.service";

/** Accounts on other chat platforms, such as Facebook Pages. */
@Module({
	imports: [OrganizationAccessModule, EncryptionModule],
	controllers: [ChannelsController, FacebookController],
	providers: [ChannelsService, FacebookGraphClient, FacebookLoginService],
})
export class ChannelsModule {}
