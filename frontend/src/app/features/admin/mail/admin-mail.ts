import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { catchError, forkJoin, of, switchMap } from 'rxjs';
import { Page } from '../../../core/models/apartment.model';
import { ADMIN_PAGE_SIZE, AdminApiService } from '../admin-api.service';
import { MailFolder, MailLayout, MailMessage, MailMessageRow, MailPlaceAction, MailTemplate } from '../admin.model';

function logoUrl(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return value === '' || /^https:\/\/\S+$/i.test(value) ? null : { logoUrl: true };
}

function optionalEmail(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return value ? Validators.email(control) : null;
}

const DEFAULT_FOLDERS: MailFolder[] = [
  { id: 'Inbox', folderId: '', folderName: 'Inbox', folderType: 'Inbox' },
  { id: 'Sent', folderId: '', folderName: 'Sent', folderType: 'Sent' },
];

const FOLDER_LABELS: Record<string, string> = {
  Inbox: $localize`:@@admin.mailFolder.Inbox:Odebrane`,
  Sent: $localize`:@@admin.mailFolder.Sent:Wysłane`,
  Drafts: $localize`:@@admin.mailFolder.Drafts:Wersje robocze`,
  Spam: $localize`:@@admin.mailFolder.Spam:Spam`,
  Trash: $localize`:@@admin.mailFolder.Trash:Kosz`,
  Archive: $localize`:@@admin.mailFolder.Archive:Archiwum`,
  Notification: $localize`:@@admin.mailFolder.Notification:Powiadomienia`,
  Outbox: $localize`:@@admin.mailFolder.Outbox:Skrzynka nadawcza`,
  Templates: $localize`:@@admin.mailFolder.Templates:Szablony`,
};

interface MailQuery {
  folder: string;
  page: number;
  sync: number;
  reload: number;
}

@Component({
  selector: 'app-admin-mail',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-mail.html',
})
export class AdminMailComponent {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private syncedTicket = 0;

  protected readonly limit = ADMIN_PAGE_SIZE;
  protected readonly query = signal<MailQuery>({ folder: 'Inbox', page: 1, sync: 1, reload: 0 });
  protected readonly mailDisabled = signal(false);
  protected readonly composing = signal(false);
  protected readonly settingsOpen = signal(false);
  protected readonly templatesOpen = signal(false);
  protected readonly attachOpen = signal(false);
  protected readonly selectedId = signal<string | null>(null);
  private readonly detailTicket = signal(0);
  private readonly openedKey = computed(() => `${this.selectedId() ?? ''}:${this.detailTicket()}`);
  protected readonly placing = signal(false);
  protected readonly sending = signal(false);
  protected readonly attached = signal<string[]>([]);
  private readonly templateReload = signal(0);

  protected readonly savingLayout = signal(false);
  protected readonly layoutForm = this.formBuilder.nonNullable.group({
    brand: ['', [Validators.required, Validators.maxLength(80)]],
    logoUrl: ['', [logoUrl, Validators.maxLength(300)]],
    footer: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  protected readonly composeForm = this.formBuilder.nonNullable.group({
    to: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    cc: ['', [optionalEmail, Validators.maxLength(200)]],
    subject: ['', [Validators.required, Validators.maxLength(200)]],
    text: ['', [Validators.required, Validators.maxLength(20_000)]],
  });

  protected readonly replyForm = this.formBuilder.nonNullable.group({
    text: ['', [Validators.required, Validators.maxLength(20_000)]],
  });

  protected readonly mailbox = toSignal(
    toObservable(this.query).pipe(
      switchMap((query) => {
        const shouldSync = query.sync !== this.syncedTicket;
        if (shouldSync) this.syncedTicket = query.sync;
        const prelude = shouldSync
          ? this.api.syncMail(query.sync > 1).pipe(
              catchError((error: unknown) => {
                this.mailDisabled.set(error instanceof HttpErrorResponse && error.status === 503);
                return of(null);
              }),
            )
          : of(null);
        return prelude.pipe(
          switchMap(() =>
            forkJoin({
              folders: this.api.listMailFolders().pipe(catchError(() => of<MailFolder[]>([]))),
              messages: this.api.listMail(query.folder, query.page).pipe(
                catchError(() => of<Page<MailMessageRow> | null>(null)),
              ),
            }),
          ),
        );
      }),
    ),
  );

  protected readonly templates = toSignal(
    toObservable(this.templateReload).pipe(
      switchMap(() => this.api.listMailTemplates().pipe(catchError(() => of<MailTemplate[]>([])))),
    ),
    { initialValue: [] as MailTemplate[] },
  );

  protected readonly opened = toSignal(
    toObservable(this.openedKey).pipe(
      switchMap(() => {
        const id = this.selectedId();
        return id ? this.api.getMail(id).pipe(catchError(() => of(null))) : of(null);
      }),
    ),
  );

  protected foldersOf(remote: MailFolder[]): MailFolder[] {
    const byType = new Map(remote.map((folder) => [folder.folderType, folder]));
    const rest = remote.filter((folder) => folder.folderType !== 'Inbox' && folder.folderType !== 'Sent');
    return [...DEFAULT_FOLDERS.map((folder) => byType.get(folder.folderType) ?? folder), ...rest];
  }

  protected folderLabel(folder: MailFolder): string {
    return FOLDER_LABELS[folder.folderType] ?? folder.folderName;
  }

  protected isAttached(id: string): boolean {
    return this.attached().includes(id);
  }

  protected toggleTemplate(id: string): void {
    this.attached.update((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : ids.length >= 3 ? ids : [...ids, id],
    );
  }

  protected selectFolder(folderType: string): void {
    this.selectedId.set(null);
    this.query.update((query) => ({ ...query, folder: folderType, page: 1 }));
  }

  protected goTo(page: number): void {
    this.query.update((query) => ({ ...query, page }));
  }

  protected refresh(): void {
    this.query.update((query) => ({ ...query, page: 1, sync: query.sync + 1 }));
  }

  /** Reloads the open folder from the stored copies, without asking Zoho again. */
  protected reloadList(): void {
    this.query.update((query) => ({ ...query, reload: query.reload + 1 }));
  }

  protected place(message: MailMessageRow, action: MailPlaceAction, event: Event): void {
    event.stopPropagation();
    if (message.direction !== 'in' || this.placing()) return;
    this.placing.set(true);
    this.api
      .placeMail(message.id, action)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.placing.set(false);
          if (updated.folderType !== this.query().folder && this.selectedId() === message.id) {
            this.selectedId.set(null);
          } else {
            this.detailTicket.update((ticket) => ticket + 1);
          }
          this.reloadList();
        },
        error: () => this.placing.set(false),
      });
  }

  protected open(message: MailMessageRow): void {
    this.composing.set(false);
    this.attachOpen.set(false);
    this.replyForm.reset();
    this.attached.set([]);
    this.selectedId.set(message.id);
  }

  protected toggleCompose(): void {
    this.composing.update((open) => !open);
    this.attachOpen.set(false);
    this.selectedId.set(null);
    this.attached.set([]);
  }

  protected send(): void {
    if (this.composeForm.invalid || this.sending()) return;
    this.sending.set(true);
    const value = this.composeForm.getRawValue();
    this.api
      .sendMail({ ...value, templateIds: this.attached() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.composeForm.reset();
          this.attached.set([]);
          this.composing.set(false);
          this.selectFolder('Sent');
        },
        error: () => this.sending.set(false),
      });
  }

  protected reply(message: MailMessage): void {
    if (this.replyForm.invalid || this.sending()) return;
    this.sending.set(true);
    this.api
      .replyMail(message.id, this.replyForm.getRawValue().text, this.attached())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sending.set(false);
          this.replyForm.reset();
          this.attached.set([]);
          this.selectFolder('Sent');
        },
        error: () => this.sending.set(false),
      });
  }

  protected onTemplateFile(input: HTMLInputElement): void {
    this.templateFileName.set(input.files?.[0]?.name ?? '');
  }

  protected addTemplate(nameInput: HTMLInputElement, fileInput: HTMLInputElement): void {
    const file = fileInput.files?.[0];
    const name = nameInput.value.trim();
    if (!file || !name) return;
    this.api
      .saveMailTemplate(name, file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          nameInput.value = '';
          fileInput.value = '';
          this.templateFileName.set('');
          this.templateReload.update((ticket) => ticket + 1);
        },
      });
  }

  protected removeTemplate(id: string): void {
    this.api
      .deleteMailTemplate(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.attached.update((ids) => ids.filter((item) => item !== id));
          this.templateReload.update((ticket) => ticket + 1);
        },
      });
  }

  constructor() {
    this.api
      .mailLayout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((layout) => this.layoutForm.setValue(layout));
  }

  /** Mail stores a full https address. The panel shows the same file from this site. */
  protected logoPreview(): string {
    const value = this.layoutForm.controls.logoUrl.value.trim();
    if (!value || this.layoutForm.controls.logoUrl.invalid) return '';
    try {
      const path = new URL(value).pathname;
      return path.startsWith('/media/') ? path : value;
    } catch {
      return value;
    }
  }

  protected saveLayout(): void {
    if (this.layoutForm.invalid || this.savingLayout()) return;
    this.savingLayout.set(true);
    this.api
      .saveMailLayout(this.layoutForm.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (layout: MailLayout) => {
          this.savingLayout.set(false);
          this.layoutForm.setValue(layout);
        },
        error: () => this.savingLayout.set(false),
      });
  }

  protected readonly noSubject = $localize`:@@admin.mailNoSubject:(bez tematu)`;
  protected readonly noFileChosen = $localize`:@@admin.mailTemplateNoFile:Nie wybrano pliku`;
  protected readonly markImportant = $localize`:@@admin.mailImportant:Oznacz jako ważne`;
  protected readonly unmarkImportant = $localize`:@@admin.mailUnimportant:Usuń oznaczenie ważne`;
  protected readonly archiveLabel = $localize`:@@admin.mailArchive:Archiwizuj`;
  protected readonly trashLabel = $localize`:@@admin.mailTrash:Przenieś do kosza`;
  protected readonly templateFileName = signal('');
}
