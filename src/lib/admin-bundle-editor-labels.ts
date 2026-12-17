import {getTranslations} from 'next-intl/server';
import {aplusModuleIds} from '@/lib/aplus-templates';

export async function adminBundleEditorLabels() {
  const t = await getTranslations('Admin');
  return {
    newBundle: t('newBundle'),
    editBundle: t('editBundle'),
    backToBundles: t('backToBundles'),
    name: t('groupName'),
    summary: t('groupDescription'),
    cover: t('bundleCover'),
    coverHint: t('bundleCoverHint'),
    video: t('bundleVideo'),
    videoHint: t('bundleVideoHint'),
    uploadVideo: t('uploadVideo'),
    uploadingVideo: t('uploadingVideo'),
    content: t('bundleContent'),
    contentHint: t('bundleContentHint'),
    groupBooks: t('groupBooks'),
    status: t('publishing'),
    draft: t('draft'),
    published: t('published'),
    save: t('saveBundle'),
    saving: t('savingBundle'),
    saved: t('bundleSaved'),
    error: t('tryAgain'),
    selectBooks: t('bundleSelectBooks'),
    imageError: t('bundleImageError'),
    videoError: t('bundleVideoError'),
    removeImage: t('removeImage'),
    aPlusModules: t('aPlusModules'),
    aplusModuleNames: aplusModuleIds.map((id) => ({id, name: t(`aplusModule_${id}`)})),
    editor: {
      editorBold: t('editorBold'),
      editorItalic: t('editorItalic'),
      editorHeading: t('editorHeading'),
      editorSubheading: t('editorSubheading'),
      editorBulletList: t('editorBulletList'),
      editorNumberedList: t('editorNumberedList'),
      editorQuote: t('editorQuote'),
      editorLinkUrl: t('editorLinkUrl'),
      editorInsertLink: t('editorInsertLink'),
      insertImage: t('insertImage'),
      uploadingImage: t('uploadingImage'),
      fileError: t('fileError')
    }
  };
}
