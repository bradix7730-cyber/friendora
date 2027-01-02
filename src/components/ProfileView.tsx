import React, { useState } from 'react';
import {Edit3,Check,GraduationCap,Camera } from 'lucide-react';
import { UserProfile, Post } from '../types';
import { FeedPost } from './FeedPost';
import { AiKeyCard } from './AiKeyCard';
import { ImageCard } from './ImageCard';
import { compressImage } from '../utils/image';

interface ProfileViewProps {
  user: UserProfile;
  posts: Post[];
  onUpdateBio: (newBio: string) => void;
  onUpdateProfile: (patch: Record<string, string>) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ user, posts, onUpdateBio, onUpdateProfile }) => {
  const [nameEditing, setNameEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(user.name);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const dataUrl = await compressImage(file, 320, 0.8);
      onUpdateProfile({ avatar: dataUrl });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not use that photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const saveName = () => {
    const name = nameDraft.trim();
    if (name.length >= 2) onUpdateProfile({ name });
    setNameEditing(false);
  };

  const [isEditing, setIsEditing] = useState(false);
  const [draftBio, setDraftBio] = useState(user.bio);

  const myPosts = posts.filter((p) => p.author.id === user.id);

  const handleEditToggle = () => {
    if (isEditing) {
      onUpdateBio(draftBio.trim() || user.bio);
      setIsEditing(false);
    } else {
      setDraftBio(user.bio);
      setIsEditing(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl overflow-hidden shadow-xs border border-slate-200/80">
        <img src={user.banner} alt="" className="w-full h-36 object-cover" />

        <div className="px-5 pb-5">
          <div className="flex items-end justify-between -mt-10 mb-3">
            <label className="relative cursor-pointer" aria-label="Change profile photo">
              <img
                src={user.avatar}
                alt={user.name}
                className={`w-20 h-20 rounded-full object-cover ring-4 ring-white shadow-md bg-white ${photoBusy ? 'opacity-50' : ''}`}
              />
              <span className="absolute bottom-0 right-0 bg-purple-600 text-white rounded-full p-1 border-2 border-white">
                <Camera className="w-3 h-3" />
              </span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { pickAvatar(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <button
              type="button"
              onClick={handleEditToggle}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isEditing ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Edit3 className="w-3.5 h-3.5 text-purple-600" />}
              <span>{isEditing ? 'Save bio' : 'Edit bio'}</span>
            </button>
          </div>

          {nameEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={40}
                className="flex-1 text-sm p-2 rounded-xl border border-purple-300 focus:outline-none"
              />
              <button type="button" onClick={saveName} className="text-xs font-bold text-purple-600 cursor-pointer">Save</button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">{user.name}</h2>
              <button type="button" onClick={() => { setNameDraft(user.name); setNameEditing(true); }} className="text-[11px] font-semibold text-purple-600 cursor-pointer">Edit name</button>
            </div>
          )}
          {photoError && <p className="text-[11px] text-rose-600 mt-1">{photoError}</p>}
          <p className="text-xs text-purple-600 font-semibold">{user.handle}</p>

          {isEditing ? (
            <textarea
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              rows={3}
              className="w-full text-xs p-2.5 mt-2 rounded-xl border border-purple-300 bg-purple-50/50 focus:outline-none"
            />
          ) : (
            <p className="text-sm text-slate-700 mt-2 leading-relaxed">{user.bio}</p>
          )}

          <div className="mt-3 space-y-1 text-xs text-slate-600">
            <p className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {user.major} • {user.university}
              </span>
            </p>
            <p>{user.year}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 text-center">
            <div className="py-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-sm font-extrabold text-slate-900">{user.friendsCount}</p>
              <p className="text-[10px] text-slate-500">Friends</p>
            </div>
            <div className="py-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-sm font-extrabold text-slate-900">{user.postsCount}</p>
              <p className="text-[10px] text-slate-500">Posts</p>
            </div>
            <div className="py-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-sm font-extrabold text-slate-900">{user.groupsCount}</p>
              <p className="text-[10px] text-slate-500">Groups</p>
            </div>
          </div>
        </div>
      </div>


      <AiKeyCard />
      <ImageCard />

      <div>
        <h3 className="text-sm font-bold text-slate-900 mb-3">Your posts</h3>
        {myPosts.length > 0 ? (
          myPosts.map((post) => (
            <FeedPost key={post.id} post={post} currentUserName={user.name} currentUserAvatar={user.avatar} />
          ))
        ) : (
          <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
            You have not posted anything yet. Share something from the home feed.
          </div>
        )}
      </div>
    </div>
  );
};
