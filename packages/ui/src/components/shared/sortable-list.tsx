import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	type DraggableAttributes,
	type DraggableSyntheticListeners,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	SortableContext,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMemo } from "react";

export interface SortableDragHandleProps {
	attributes: DraggableAttributes;
	listeners: DraggableSyntheticListeners;
}

export interface SortableRenderContext<T extends { id: string }> {
	item: T;
	index: number;
	isDragging: boolean;
	dragHandleProps: SortableDragHandleProps;
}

interface SortableItemProps<T extends { id: string }> {
	item: T;
	index: number;
	renderItem: (context: SortableRenderContext<T>) => React.ReactNode;
}

function SortableItem<T extends { id: string }>({
	item,
	index,
	renderItem,
}: SortableItemProps<T>) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: item.id });

	return (
		<div
			ref={setNodeRef}
			style={{
				transform: CSS.Transform.toString(transform),
				transition,
				opacity: isDragging ? 0.6 : undefined,
			}}
		>
			{renderItem({
				item,
				index,
				isDragging,
				dragHandleProps: { attributes, listeners },
			})}
		</div>
	);
}

export interface SortableListProps<T extends { id: string }> {
	items: T[];
	renderItem: (context: SortableRenderContext<T>) => React.ReactNode;
	onReorder: (fromIndex: number, toIndex: number) => void;
	className?: string;
}

export function SortableList<T extends { id: string }>({
	items,
	renderItem,
	onReorder,
	className,
}: SortableListProps<T>) {
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	const ids = useMemo(() => items.map((item) => item.id), [items]);

	const handleDragEnd = (event: DragEndEvent) => {
		const { active, over } = event;
		if (!over || active.id === over.id) return;

		const fromIndex = ids.indexOf(String(active.id));
		const toIndex = ids.indexOf(String(over.id));
		if (fromIndex === -1 || toIndex === -1) return;

		onReorder(fromIndex, toIndex);
	};

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={closestCenter}
			onDragEnd={handleDragEnd}
		>
			<SortableContext items={ids} strategy={verticalListSortingStrategy}>
				<div className={className}>
					{items.map((item, index) => (
						<SortableItem
							key={item.id}
							item={item}
							index={index}
							renderItem={renderItem}
						/>
					))}
				</div>
			</SortableContext>
		</DndContext>
	);
}
