import React, { useEffect, useState } from 'react';
import { Check, Lock, Plus, Radio, ShieldAlert, Users } from 'lucide-react';
import type { ChannelInfo, CommunityInfo } from '../../packages/shared-types';
import { usePurla } from '../context/PurlaContext';
import {
  AvatarView,
  PlushButton,
  PlushCard,
  PlushDialog,
  PlushTextArea,
  PlushTextField,
  PlushToggle,
  QrShareModal,
} from './PlushPrimitives';

export function CommunitiesAndChannels({ mode }: { mode: 'communities' | 'channels' }) {
  const { api, showToast } = usePurla();
  const [communities, setCommunities] = useState<CommunityInfo[]>([]);
  const [channels, setChannels] = useState<ChannelInfo[]>([]);
  const [reports, setReports] = useState<Array<{ id: string; targetType: string; targetId: string; reason: string; details: string; status: string }>>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [shareItem, setShareItem] = useState<{ title: string; subtitle: string; url: string } | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Design');
  const [rules, setRules] = useState('Be respectful, protect privacy, and avoid spam.');
  const [isPrivate, setIsPrivate] = useState(false);

  const loadData = async () => {
    try {
      if (mode === 'communities') {
        const [cRes, rRes] = await Promise.all([api.listCommunities(), api.listReports()]);
        setCommunities(cRes.communities);
        setReports(rRes.reports);
      } else {
        const chRes = await api.listChannels();
        setChannels(chRes.channels);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, [mode]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'communities') {
        await api.createCommunity({ name, description, rules, category });
        showToast('Community created');
      } else {
        await api.createChannel({ name, description, isPrivate });
        showToast('Channel created');
      }
      setCreateOpen(false);
      setName('');
      setDescription('');
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Creation failed');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl">
              {mode === 'communities' ? 'Communities & Interest Circles' : 'Public & Private Channels'}
            </h2>
            <p className="text-sm text-[#684A58] dark:text-[#D4B7C3] mt-0.5">
              {mode === 'communities'
                ? 'Participate in moderated groups with clear community rules.'
                : 'Follow focused creator broadcasts and editorial dispatches.'}
            </p>
          </div>
          <PlushButton onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" />
            {mode === 'communities' ? 'New Community' : 'New Channel'}
          </PlushButton>
        </div>

        {mode === 'communities' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {communities.map((comm) => (
              <PlushCard key={comm.id} material="velvet" className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <AvatarView src={comm.avatarUrl} name={comm.name} size="md" embroidered />
                      <div>
                        <h3 className="font-display font-bold text-base">{comm.name}</h3>
                        <p className="text-xs text-[#8C6D7B]">
                          {comm.category} · <span className="font-mono-tabular">{comm.membersCount}</span> members
                        </p>
                      </div>
                    </div>
                    <PlushButton
                      size="sm"
                      variant={comm.isMember ? 'secondary' : 'primary'}
                      onClick={async () => {
                        try {
                          const res = await api.toggleJoinCommunity(comm.id);
                          setCommunities((prev) =>
                            prev.map((c) =>
                              c.id === comm.id ? { ...c, isMember: res.isMember, membersCount: res.membersCount } : c
                            )
                          );
                        } catch (err: any) {
                          showToast(err?.message || 'Action unavailable');
                        }
                      }}
                    >
                      {comm.isMember ? 'Joined' : 'Join'}
                    </PlushButton>
                  </div>
                  <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">{comm.description}</p>
                  {comm.rules && (
                    <div className="p-3 rounded-2xl plush-stitch text-xs text-[#623D4E] dark:text-[#E3C7D3] whitespace-pre-line">
                      <span className="font-semibold text-[#321323] dark:text-[#F7E8DC] block mb-1">Community Rules</span>
                      {comm.rules}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#321323]/8 dark:border-[#F7E8DC]/8 text-xs">
                  <span className="text-[#8C6D7B] inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Role: {comm.myRole || 'Visitor'}
                  </span>
                  <PlushButton
                    size="sm"
                    variant="champagne"
                    onClick={() =>
                      setShareItem({
                        title: comm.name,
                        subtitle: comm.description,
                        url: `${window.location.origin}/?community=${comm.slug}`,
                      })
                    }
                  >
                    Share invite
                  </PlushButton>
                </div>
              </PlushCard>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {channels.map((ch) => (
              <PlushCard key={ch.id} material="velvet" className="p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <AvatarView src={ch.avatarUrl} name={ch.name} size="md" embroidered />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display font-bold text-base">{ch.name}</h3>
                        {ch.isPrivate && <Lock className="w-3.5 h-3.5 text-[#8C6D7B]" />}
                      </div>
                      <p className="text-xs text-[#8C6D7B]">
                        {ch.isPrivate ? 'Private channel' : 'Public channel'} ·{' '}
                        <span className="font-mono-tabular">{ch.subscribersCount}</span> subscribers
                      </p>
                    </div>
                  </div>
                  <PlushButton
                    size="sm"
                    variant={ch.isSubscribed ? 'secondary' : 'primary'}
                    onClick={async () => {
                      try {
                        const res = await api.toggleSubscribeChannel(ch.id);
                        setChannels((prev) =>
                          prev.map((item) =>
                            item.id === ch.id
                              ? { ...item, isSubscribed: res.isSubscribed, subscribersCount: res.subscribersCount }
                              : item
                          )
                        );
                      } catch (err: any) {
                        showToast(err?.message || 'Action unavailable');
                      }
                    }}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    {ch.isSubscribed ? 'Subscribed' : 'Subscribe'}
                  </PlushButton>
                </div>
                <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">{ch.description}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#321323]/8 text-xs">
                  <span className="text-[#8C6D7B]">Handle: @{ch.slug}</span>
                  <PlushButton
                    size="sm"
                    variant="champagne"
                    onClick={() =>
                      setShareItem({
                        title: ch.name,
                        subtitle: ch.description,
                        url: `${window.location.origin}/?channel=${ch.slug}`,
                      })
                    }
                  >
                    Share channel QR
                  </PlushButton>
                </div>
              </PlushCard>
            ))}
          </div>
        )}

        {mode === 'communities' && reports.length > 0 && (
          <PlushCard material="quilted" className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#DF6698]" />
              <h3 className="font-display font-bold text-base">Community Moderation Queue</h3>
            </div>
            <div className="divide-y divide-[#321323]/8">
              {reports.map((rep) => (
                <div key={rep.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold">
                      {rep.targetType} · {rep.reason.replace('_', ' ')} · <span className="uppercase">{rep.status}</span>
                    </p>
                    <p className="text-[#684A58] dark:text-[#D4B7C3]">{rep.details || 'No additional notes'}</p>
                  </div>
                  {rep.status === 'open' && (
                    <div className="flex gap-2">
                      <PlushButton
                        size="sm"
                        variant="secondary"
                        onClick={() => api.resolveReport(rep.id, 'dismissed').then(loadData)}
                      >
                        Dismiss
                      </PlushButton>
                      <PlushButton size="sm" onClick={() => api.resolveReport(rep.id, 'resolved').then(loadData)}>
                        <Check className="w-3.5 h-3.5" /> Resolve
                      </PlushButton>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </PlushCard>
        )}
      </div>

      <PlushDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={mode === 'communities' ? 'Create Community' : 'Create Broadcast Channel'}
        material="velvet"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <PlushTextField required value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          <PlushTextArea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the focus and purpose..."
          />
          {mode === 'communities' ? (
            <>
              <PlushTextField
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category (e.g. Design, Audio, Privacy)"
              />
              <PlushTextArea
                rows={2}
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                placeholder="Community rules"
              />
            </>
          ) : (
            <PlushToggle
              checked={isPrivate}
              onChange={setIsPrivate}
              label="Private invite-only channel"
              description="Only invited subscribers can view posts"
            />
          )}
          <div className="flex justify-end gap-2 pt-2">
            <PlushButton type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </PlushButton>
            <PlushButton type="submit">Create</PlushButton>
          </div>
        </form>
      </PlushDialog>

      {shareItem && (
        <QrShareModal
          title={shareItem.title}
          subtitle={shareItem.subtitle}
          shareUrl={shareItem.url}
          onClose={() => setShareItem(null)}
        />
      )}
    </div>
  );
}
