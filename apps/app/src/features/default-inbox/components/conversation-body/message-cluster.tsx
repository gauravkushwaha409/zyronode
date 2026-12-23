import { Avatar, Typography } from "@package/ui";
import type { Message } from "../../types";
import type { MessageCluster as MessageClusterType } from "../../utility";
import { InternalNotesMessageItem } from "../message-item/internal-notes";
import { TextMessage } from "../message-item/text-message";
import { formatMessageTime } from "../../utility";

interface MessageClusterProps {
	cluster: MessageClusterType;
}

export function MessageCluster({ cluster }: MessageClusterProps) {
	const isVisitor = cluster.senderType === "visitor";
	const isAI = cluster.senderType === "ai";

	return (
		<div
			className={`flex items-start gap-x-2.5 ${isVisitor ? "self-start" : "self-end flex-row-reverse"}`}
		>
			<div className="relative shrink-0">
				<Avatar
					size="default"
					fallbackType="icon"
					image={cluster.sender.avatar ?? undefined}
					className={
						cluster.sender.bg_color
							? `bg-[${cluster.sender.bg_color}]`
							: isAI
							? "bg-purple-500"
							: undefined
					}
				/>
				<div
					className={`size-2 rounded-full absolute bottom-0 right-0 border border-white ${
						isAI ? "bg-purple-200" : "bg-success-200"
					}`}
				/>
			</div>

			<div className={`flex flex-col gap-y-1 ${isVisitor ? "" : "items-end"}`}>
				{cluster.messages.map((message) => (
					<MessageContent key={message.uuid} message={message} />
				))}
			</div>
		</div>
	);
}

function MessageContent({ message }: { message: Message.ConversationMessage }) {
	const isVisitor = message.sender_type === "visitor";
	const isAgent = message.sender_type === "agent";
	const isAI = message.sender_type === "ai";

	return (
		<>
			{isAI && <AIMessage message={message} />}
			{isAgent && message.message_type === "text" && (
				<TextMessage message={message} />
			)}
			{isAgent && message.message_type === "internal_note" && (
				<InternalNotesMessageItem message={message} />
			)}
			{isVisitor && <TextMessage message={message} />}
		</>
	);
}

function AIMessage({ message }: { message: Message.ConversationMessage }) {
	const time = formatMessageTime(new Date(message.created_at));

	return (
		<div className="flex flex-col gap-y-1 items-end self-end">
			<div className="max-w-sm px-3 py-2 flex flex-col gap-y-1 justify-between rounded-t-[6px] rounded-bl-[6px] rounded-br-[6px] bg-purple-100 text-purple-900 shadow-[0_1px_10px_0_rgba(0,0,0,0.02)]">
				<div
					dangerouslySetInnerHTML={{ __html: message.content ?? "" }}
					className="typo-t4 font-medium"
				/>

				{message.reply_to && (
					<div className="py-1.5 flex items-stretch gap-x-3">
						<div className="w-px bg-purple-300" />
						<div
							dangerouslySetInnerHTML={{ __html: message.reply_to.content ?? "" }}
							className="typo-t4 font-medium text-purple-700"
						/>
					</div>
				)}

				<div className="ml-auto flex items-center gap-x-0.75">
					{message.is_edited && (
						<Typography.Cap className="text-purple-500" weight="medium">
							Edited ·
						</Typography.Cap>
					)}
					<Typography.Cap className="text-purple-500" weight="medium">
						AI · {time}
					</Typography.Cap>
				</div>
			</div>
		</div>
	);
}
