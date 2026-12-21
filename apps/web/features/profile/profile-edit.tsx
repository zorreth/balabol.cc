'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { type Resolver, Controller, useForm } from 'react-hook-form';
import { ChevronLeft, Share, SquarePen } from 'lucide-react';
import { valibotResolver } from '@hookform/resolvers/valibot';
import { type User, type UserUpdate, UserUpdateSchema } from '@repo/schemas';

import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Field,
  FieldGroup,
  FieldSet,
  FieldLabel,
  FieldError,
} from '@/components/ui/field';

import { ProfileView } from './profile-view';
import { updateUserAction } from './actions';

function subscribe(callback: () => void) {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

function getSnapshot() {
  return new URLSearchParams(window.location.search).has('edit');
}

function getServerSnapshot() {
  return false;
}

export function ProfileEdit({ user }: { user: User }) {
  const [shareState, setShareState] = useState<'idle' | 'success' | 'error'>('idle');
  const isEdit = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setIsEdit = (value: boolean) => {
    const url = new URL(window.location.href);

    if (value) {
      url.searchParams.set('edit', '1');
    } else {
      url.searchParams.delete('edit');
    }

    window.history.pushState({}, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const { control, handleSubmit } = useForm({
    resolver: valibotResolver(UserUpdateSchema) as Resolver<UserUpdate>,
    defaultValues: {
      username: user.username,
      displayName: user.displayName || user.username,
      bio: user.bio ?? '',
    },
  });

  const t = useTranslations('Profile');

  const onSubmit = handleSubmit(async (data) => {
    try {
      await updateUserAction(data);
    } catch (error) {
      console.log(error);
    }
  });

  const onShare = async () => {
    if (shareState !== 'idle') return;

    const url = new URL(window.location.href);
    url.search = '';

    try {
      await navigator.clipboard.writeText(url.toString());
      setShareState('success');
    } catch (error) {
      console.error(error);
      setShareState('error');
    } finally {
      setTimeout(() => setShareState('idle'), 1500);
    }
  };

  return (
    <>
      <header className="flex justify-between fixed w-screen px-4 top-4">
        <Link
          href="/"
          className={buttonVariants({ variant: 'secondary', size: 'icon-lg' })}
        >
          <ChevronLeft />
        </Link>

        <div className="flex items-center gap-4">
          <Button variant="secondary" size="lg" onClick={onShare}>
            <Share />
            {shareState === 'idle'
              ? t('share')
              : shareState === 'success'
                ? t('shareSuccess')
                : t('shareError')}
          </Button>

          <div className="flex items-center gap-2">
            <Switch id="edit-mode" checked={isEdit} onCheckedChange={setIsEdit} />
            <Label htmlFor="edit-mode">{t('editMode')}</Label>
          </div>
        </div>
      </header>

      {isEdit ? (
        <main className="flex flex-col items-center py-8 px-2">
          <Avatar
            size="xl"
            className="relative mb-4 hover:opacity-80 cursor-pointer group"
          >
            <AvatarImage src={user.avatarUrl} />
            <AvatarFallback>{user.username.at(0)?.toUpperCase()}</AvatarFallback>

            <SquarePen
              className="absolute top-1/2 left-1/2 -translate-1/2 hidden group-hover:block"
              color="white"
              size={48}
            />
          </Avatar>

          <form onSubmit={onSubmit} className="max-w-96 w-full">
            <FieldSet>
              <FieldGroup>
                <Controller
                  name="displayName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>{t('displayName')}</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        placeholder={t('displayNamePlaceholder')}
                        className="text-center font-bold"
                        autoComplete="off"
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />

                <Controller
                  name="username"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>{t('username')}</FieldLabel>
                      <Input
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        placeholder={t('usernamePlaceholder')}
                        autoComplete="off"
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />

                <Controller
                  name="bio"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>{t('bio')}</FieldLabel>
                      <Textarea
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        placeholder={t('bioPlaceholder')}
                      />
                      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    </Field>
                  )}
                />
              </FieldGroup>

              <FieldGroup>
                <Button type="submit">{t('update')}</Button>
              </FieldGroup>
            </FieldSet>
          </form>
        </main>
      ) : (
        <ProfileView user={user} />
      )}
    </>
  );
}
