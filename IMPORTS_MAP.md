# КАРТА СВЯЗЕЙ ПРОЕКТА (Автоматическая)

Этот файл сгенерирован скриптом. Он показывает, какой файл кого импортирует и какие функции выносит в глобальную область (window).

## 📄 api/albums_folders.js
**Импортирует:**
- `./photos.js`
- `./supabase.js`

---
## 📄 api/auth.js
**Импортирует:**
- `./supabase.js`

---
## 📄 api/invitations.js
**Импортирует:**
- `./supabase.js`

---
## 📄 api/logger.js
**Импортирует:**
- `./auth.js`
- `./supabase.js`

---
## 📄 api/objects.js
**Импортирует:**
- `./supabase.js`

---
## 📄 api/photos.js
**Импортирует:**
- `./supabase.js`

---
## 📄 api/supabase.js
**Импортирует:**
- `https://esm.sh/@supabase/supabase-js@2`

---
## 📄 brain/engine/action.js
**Импортирует:**
- `../../api/supabase.js`

---
## 📄 brain/engine/reasoning.js
*Нет импортов и глобальных экспортов.*

---
## 📄 brain/engine/understanding.js
**Импортирует:**
- `../nlu/groq.js`
- `../nlu/normalize.js`
- `../nlu/rules.js`

---
## 📄 brain/index.js
**Импортирует:**
- `./engine/action.js`
- `./engine/reasoning.js`
- `./engine/understanding.js`
**Выносит в window:**
- `window.MasterBossBrain`
- `window.brainTest`

---
## 📄 brain/nlu/groq.js
*Нет импортов и глобальных экспортов.*

---
## 📄 brain/nlu/normalize.js
*Нет импортов и глобальных экспортов.*

---
## 📄 brain/nlu/rules.js
**Импортирует:**
- `./normalize.js`

---
## 📄 debug.js
*Нет импортов и глобальных экспортов.*

---
## 📄 main.js
**Импортирует:**
- `./api/auth.js`
- `./api/supabase.js`
- `./modals/add_menu.js`
- `./modals/audio_modal.js`
- `./screens/login.js`
- `./screens/menu.js`
- `./ui/assistant_capsule.js`
- `./ui/floating_menu.js`
**Выносит в window:**
- `window.hideGalleryCapsule`
- `window.hideSplash`
- `window.openAccount`
- `window.openAccountSection`
- `window.openAddMenu`
- `window.openCalendar`
- `window.openCameraModal`
- `window.openDiary`
- `window.openDiaryCreate`
- `window.openFinance`
- `window.openMenu`
- `window.openNewObject`
- `window.openNewTask`
- `window.openNotepad`
- `window.openObjects`
- `window.openPhotos`
- `window.openSocial`
- `window.openTasks`
- `window.renderMainMenu`
- `window.setNavActive`
- `window.showGalleryCapsule`

---
## 📄 modals/add_menu.js
**Импортирует:**
- `./menu_items.js`

---
## 📄 modals/audio_modal.js
*Нет импортов и глобальных экспортов.*

---
## 📄 modals/camera_modal.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.openCameraModal`

---
## 📄 modals/diary_create.js
**Импортирует:**
- `../api/auth.js`
- `../api/supabase.js`
**Выносит в window:**
- `window.openDiaryCreate`

---
## 📄 modals/diary_edit.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.deleteDiaryEntry`
- `window.openAddDiaryEntry`
- `window.openDiaryActions`
- `window.openEditDiaryEntry`
- `window.saveDiaryEntry`
- `window.saveNewDiaryEntry`

---
## 📄 modals/finance_operation.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window._financeType`
- `window.deleteFinanceInline`
- `window.openAddFinance`
- `window.openEditFinanceInline`
- `window.saveFinance`
- `window.saveFinanceInline`
- `window.setFinanceType`

---
## 📄 modals/menu_items.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.uploadFromMenu`

---
## 📄 modals/object_create.js
**Импортирует:**
- `../api/objects.js`
- `../api/supabase.js`
**Выносит в window:**
- `window.openNewObject`
- `window.saveNewObject`

---
## 📄 modals/object_edit.js
**Импортирует:**
- `../api/objects.js`
- `../api/supabase.js`
- `../screens/objects.js`
**Выносит в window:**
- `window.closeObjectEdit`
- `window.openObjectEdit`
- `window.saveObject`

---
## 📄 modals/photo_link_modal.js
**Импортирует:**
- `../api/photos.js`
- `../api/supabase.js`
**Выносит в window:**
- `window.openPhotoLinkModal`

---
## 📄 modals/photo_search.js
**Импортирует:**
- `../api/photos.js`
- `../api/supabase.js`
**Выносит в window:**
- `window.openPhotoFromSearch`
- `window.openPhotoSearch`

---
## 📄 modals/photo_select.js
**Выносит в window:**
- `window._isLongPress`
- `window._longPressTimer`
- `window._selectMode`
- `window._selectedPhotos`
- `window.deleteSelectedPhotos`
- `window.exitSelectMode`
- `window.handlePhotoClick`

---
## 📄 modals/photo_title.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.openEditPhotoTitle`
- `window.savePhotoTitle`

---
## 📄 modals/photo_upload.js
**Импортирует:**
- `../api/photos.js`
- `../api/supabase.js`
**Выносит в window:**
- `window._cancelCategoryPicker`
- `window._confirmCategory`
- `window._selectCategory`
- `window.deleteTaskPhoto`
- `window.openCategoryPicker`
- `window.openSmartCategoryPicker`
- `window.uploadTaskPhoto`

---
## 📄 modals/task_actions.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.deleteTask`
- `window.openTaskActions`

---
## 📄 modals/task_create.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.handlePhotoAttach`
- `window.openNewTask`
- `window.saveNewTask`
- `window.setNewTaskQuickDate`
- `window.toggleNewTaskDeadlineType`

---
## 📄 modals/task_field_edit.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window._modalCalRangeEnd`
- `window._modalCalRangeStart`
- `window._selectPriority`
- `window.openEditField`
- `window.saveEditField`
- `window.toggleDeadlineType`

---
## 📄 screens/account/_stub.js
*Нет импортов и глобальных экспортов.*

---
## 📄 screens/account/account.js
**Импортирует:**
- `./profile.js`
**Выносит в window:**
- `window._capsuleWasExpanded`
- `window.openAccount`
- `window.openAccountSection`
- `window.restoreCapsules`

---
## 📄 screens/account/company.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountCompany`

---
## 📄 screens/account/contacts.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountContacts`

---
## 📄 screens/account/danger.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountDanger`

---
## 📄 screens/account/data.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountData`

---
## 📄 screens/account/devices.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountDevices`

---
## 📄 screens/account/finance.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountFinance`

---
## 📄 screens/account/help.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountHelp`

---
## 📄 screens/account/integrations.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountIntegrations`

---
## 📄 screens/account/notifications.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountNotifications`

---
## 📄 screens/account/objects.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountObjects`

---
## 📄 screens/account/privacy.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountPrivacy`

---
## 📄 screens/account/profile.js
**Импортирует:**
- `./profile_api.js`
- `./profile_constants.js`
**Выносит в window:**
- `window.handleAvatarUpload`
- `window.openAccountProfile`
- `window.openAddSkillModal`
- `window.openPositionSelector`
- `window.removeSkill`
- `window.saveNewSkill`
- `window.saveProf`
- `window.selectPosition`
- `window.showToast`
- `window.updateHeaderAvatar`
- `window.updateSkillProfessions`

---
## 📄 screens/account/profile_api.js
**Импортирует:**
- `../../api/auth.js`
- `../../api/supabase.js`

---
## 📄 screens/account/profile_constants.js
*Нет импортов и глобальных экспортов.*

---
## 📄 screens/account/security.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountSecurity`

---
## 📄 screens/account/subscription.js
**Импортирует:**
- `./_stub.js`
**Выносит в window:**
- `window.openAccountSubscription`

---
## 📄 screens/albums.js
**Импортирует:**
- `../api/albums_folders.js`
- `../api/photos.js`
- `../api/supabase.js`
**Выносит в window:**
- `window._newAlbumFiles`
- `window.closeAlbumModal`
- `window.deleteAlbum`
- `window.handleNewAlbumFiles`
- `window.openAlbum`
- `window.openCreateAlbumModal`
- `window.removePhotoFromAlbum`
- `window.renderAlbumsTab`
- `window.uploadToAlbum`

---
## 📄 screens/calendar.js
**Выносит в window:**
- `window.changeMonth`
- `window.selectYearMonth`
- `window.showDay`
- `window.switchCalView`

---
## 📄 screens/cashflow.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.openCashFlow`
- `window.renderCashFlow`

---
## 📄 screens/chat.js
**Импортирует:**
- `../brain/index.js`

---
## 📄 screens/diary.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.openDiary`
- `window.renderDiary`

---
## 📄 screens/finance.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.openFinance`
- `window.renderFinance`

---
## 📄 screens/folders.js
**Импортирует:**
- `../api/albums_folders.js`
- `../api/supabase.js`
**Выносит в window:**
- `window.closeFolderModal`
- `window.createNewFolder`
- `window.openFolder`
- `window.renderFoldersTab`

---
## 📄 screens/invite.js
**Импортирует:**
- `../api/invitations.js`

---
## 📄 screens/login.js
**Импортирует:**
- `../api/auth.js`
- `../api/supabase.js`

---
## 📄 screens/menu.js
**Выносит в window:**
- `window.openMenu`

---
## 📄 screens/notepad.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.deleteNote`
- `window.openNewNote`
- `window.openNote`
- `window.togglePinNote`

---
## 📄 screens/objectDetail.js
**Импортирует:**
- `../api/objects.js`
- `../api/supabase.js`
- `./invite.js`
**Выносит в window:**
- `window.deleteObjectById`
- `window.openObjectActions`

---
## 📄 screens/objectEdit.js
**Импортирует:**
- `../api/objects.js`

---
## 📄 screens/objects.js
**Импортирует:**
- `../api/supabase.js`
- `../ui/card.js`

---
## 📄 screens/photos.js
**Импортирует:**
- `../api/photos.js`
- `./albums.js`
- `./folders.js`
- `./photos_full.js`
- `./photos_grid.js`
**Выносит в window:**
- `window._capsuleWasExpanded`
- `window._galleryFilter`
- `window._galleryIndex`
- `window._galleryPhotos`
- `window._galleryTab`
- `window.handleGalleryScroll`
- `window.openFullGallery`
- `window.openPhotos`
- `window.renderPhotos`
- `window.switchGalleryTab`
- `window.updateGalleryTabs`

---
## 📄 screens/photos_full.js
**Импортирует:**
- `../api/photos.js`
**Выносит в window:**
- `window._capsuleWasExpanded`

---
## 📄 screens/photos_grid.js
**Импортирует:**
- `../api/photos.js`
**Выносит в window:**
- `window._monthHeaders`

---
## 📄 screens/settings.js
**Импортирует:**
- `../ui/floating_menu.js`
**Выносит в window:**
- `window.collapseCapsuleInSettings`
- `window.openMenuSettings`
- `window.openWidgetSettings`

---
## 📄 screens/taskDetail.js
**Импортирует:**
- `../api/supabase.js`
- `./task_detail_parts.js`
**Выносит в window:**
- `window.openTaskDetail`

---
## 📄 screens/taskEdit.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window.openEditTask`
- `window.openEditTaskModal`
- `window.saveEditTaskModal`
- `window.saveTaskChanges`
- `window.toggleDeadlineType`

---
## 📄 screens/task_detail_parts.js
*Нет импортов и глобальных экспортов.*

---
## 📄 screens/task_gallery.js
**Импортирует:**
- `../api/photos.js`
- `../api/supabase.js`
**Выносит в window:**
- `window.closePhotoGallery`
- `window.galleryJumpTo`
- `window.galleryNext`
- `window.galleryPhotoActions`
- `window.galleryPrev`
- `window.gallerySwitchCategory`
- `window.openPhotoGallery`
- `window.safePhotoId`
- `window.taskGalleryUnlinkPhoto`

---
## 📄 screens/tasks.js
**Импортирует:**
- `../api/supabase.js`
- `../ui/card.js`

---
## 📄 social/api.js
**Импортирует:**
- `../api/supabase.js`

---
## 📄 social/index.js
**Импортирует:**
- `./ui.js`

---
## 📄 social/mic.js
*Нет импортов и глобальных экспортов.*

---
## 📄 social/ui.js
**Импортирует:**
- `../api/supabase.js`
- `../brain/index.js`
- `./api.js`
**Выносит в window:**
- `window.closeChat`
- `window.openChat`

---
## 📄 ui/assistant_capsule.js
**Импортирует:**
- `../api/supabase.js`
- `../social/api.js`
**Выносит в window:**
- `window.hideAssistant`
- `window.openAssistant`
- `window.openAssistantWithText`
- `window.showAssistant`

---
## 📄 ui/calendar_modal.js
**Выносит в window:**
- `window._modalCalMode`
- `window._modalCalMonth`
- `window._modalCalRangeEnd`
- `window._modalCalRangeStart`
- `window._modalCalSelected`
- `window._modalCalYear`
- `window.changeModalMonth`
- `window.handleCalendarDayClick`
- `window.openCustomCalendar`
- `window.renderCalendar`
- `window.saveRangeFromCalendar`
- `window.setModalQuickDate`

---
## 📄 ui/calendar_widget.js
**Импортирует:**
- `../api/supabase.js`
**Выносит в window:**
- `window._calendarCallback`
- `window._calendarSelectDate`

---
## 📄 ui/card.js
*Нет импортов и глобальных экспортов.*

---
## 📄 ui/confirm.js
**Выносит в window:**
- `window.showConfirm`
- `window.showPrompt`

---
## 📄 ui/floating_menu.js
*Нет импортов и глобальных экспортов.*

---
## 📄 ui/stub.js
**Выносит в window:**
- `window.showStub`

---
