import { Client } from '@microsoft/microsoft-graph-client';

// --- CHATS ---

export async function listChats(client: Client) {
  return client.api('/me/chats')
    .expand('members')
    .select('id,topic,chatType,lastMessagePreview,createdDateTime,members')
    .top(30)
    .orderby('lastMessagePreview/createdDateTime DESC')
    .get();
}

export async function getChatMessages(client: Client, chatId: string) {
  return client.api(`/me/chats/${chatId}/messages`)
    .top(50)
    .orderby('createdDateTime ASC')
    .get();
}

export async function sendChatMessage(client: Client, chatId: string, content: string) {
  return client.api(`/me/chats/${chatId}/messages`)
    .post({ body: { content, contentType: 'text' } });
}

// --- TEAMS & CHANNELS ---

export async function listJoinedTeams(client: Client) {
  return client.api('/me/joinedTeams')
    .select('id,displayName,description')
    .get();
}

export async function listChannels(client: Client, teamId: string) {
  return client.api(`/teams/${teamId}/channels`)
    .select('id,displayName,description')
    .get();
}

export async function getChannelMessages(client: Client, teamId: string, channelId: string) {
  return client.api(`/teams/${teamId}/channels/${channelId}/messages`)
    .top(30)
    .get();
}

// --- CALENDAR ---

export async function getCalendarEvents(client: Client, startDate: string, endDate: string) {
  return client.api('/me/calendarView')
    .query({ startDateTime: startDate, endDateTime: endDate })
    .select('id,subject,start,end,location,organizer,isOnlineMeeting,onlineMeeting,attendees')
    .orderby('start/dateTime')
    .top(50)
    .get();
}

// --- ONLINE MEETINGS (Calls) ---

export async function getOnlineMeetings(client: Client) {
  return client.api('/me/onlineMeetings')
    .top(30)
    .get();
}

// --- USER PROFILE ---

export async function getMe(client: Client) {
  return client.api('/me')
    .select('id,displayName,mail,userPrincipalName')
    .get();
}
