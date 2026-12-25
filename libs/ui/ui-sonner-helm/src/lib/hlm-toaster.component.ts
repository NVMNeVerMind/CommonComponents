import {booleanAttribute, ChangeDetectionStrategy, Component, computed, input, numberAttribute, ViewEncapsulation} from '@angular/core';
import {hlm} from '@spartan-ng/ui-core';
import type {ClassValue} from 'clsx';
import {NgxSonnerToaster, type ToasterProps} from 'ngx-sonner';

@Component({
    selector: 'hlm-toaster',
    imports: [NgxSonnerToaster],
    template: `
		<ngx-sonner-toaster
			[class]="_computedClass()"
			[invert]="invert()"
			[theme]="theme()"
			[position]="position()"
			[hotKey]="hotKey()"
			[richColors]="richColors()"
			[expand]="expand()"
			[duration]="duration()"
			[visibleToasts]="visibleToasts()"
			[closeButton]="closeButton()"
			[toastOptions]="toastOptions()"
			[offset]="offset()"
			[dir]="dir()"
			[style]="userStyle()"
		/>
	`,
    styles: `
		[data-rich-colors=true] [data-sonner-toast][data-type=error],
		[data-rich-colors=true] [data-sonner-toast][data-type=error] [data-close-button] {
			--error-bg: hsl(var(--destructive-foreground));
			--error-border: hsl(var(--destructive));
			--error-text: hsl(var(--destructive));
		}

		[data-rich-colors=true] [data-sonner-toast][data-type=error] [data-button] {
			background: hsl(var(--destructive));
			color: hsl(var(--destructive-foreground));
		}

		/* Teal is --secondary for teachers and admins but --primary for students */
		[data-rich-colors=true] [data-sonner-toast][data-type=success],
		[data-rich-colors=true] [data-sonner-toast][data-type=success] [data-close-button] {
			--toast-teal: hsl(177 44% 40%);
			--success-bg: hsl(0 0% 98%);
			--success-border: var(--toast-teal);
			--success-text: var(--toast-teal);
		}

		[data-rich-colors=true] [data-sonner-toast][data-type=success] [data-button] {
			background: var(--toast-teal);
			color: hsl(0 0% 98%);
		}
	`,
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class HlmToasterComponent {
	public readonly invert = input<ToasterProps['invert'], boolean | string>(false, {
		transform: booleanAttribute,
	});
	public readonly theme = input<ToasterProps['theme']>('light');
	public readonly position = input<ToasterProps['position']>('bottom-right');
	public readonly hotKey = input<ToasterProps['hotkey']>(['altKey', 'KeyT']);
	public readonly richColors = input<ToasterProps['richColors'], boolean | string>(false, {
		transform: booleanAttribute,
	});
	public readonly expand = input<ToasterProps['expand'], boolean | string>(false, {
		transform: booleanAttribute,
	});
	public readonly duration = input<ToasterProps['duration'], number | string>(4000, {
		transform: numberAttribute,
	});
	public readonly visibleToasts = input<ToasterProps['visibleToasts'], number | string>(3, {
		transform: numberAttribute,
	});
	public readonly closeButton = input<ToasterProps['closeButton'], boolean | string>(false, {
		transform: booleanAttribute,
	});
	public readonly toastOptions = input<ToasterProps['toastOptions']>({
		classes: {
			toast:
				'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
			title: 'group-data-[type=error]:!text-destructive',
			description: 'group-[.toast]:text-muted-foreground',
			actionButton:
				'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-data-[type=error]:!bg-destructive group-data-[type=error]:!text-destructive-foreground',
			cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
		},
	});
	public readonly offset = input<ToasterProps['offset']>(null);
	public readonly dir = input<ToasterProps['dir']>('auto');
	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	public readonly userStyle = input<Record<string, string>>({}, { alias: 'style' });

	protected readonly _computedClass = computed(() => hlm('toaster group', this.userClass()));
}
