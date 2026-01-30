import { Client } from '@microsoft/microsoft-graph-client';

const msalConfig = {
  auth: {
    clientId: "3e09f5e1-a255-4110-97fe-595ba0f401f7",
    authority: "https://login.microsoftonline.com/common",
    redirectUri: "http://localhost:3000",
  },
  cache: {
    cacheLocation: "sessionStorage" as const,
    storeAuthStateInCookie: false,
  }
};

export const SCOPES = {
  mail: ["Mail.Read", "User.Read"],
  teams: [
    "Chat.Read",
    "Chat.ReadWrite",
    "ChatMessage.Send",
    "Team.ReadBasic.All",
    "Channel.ReadBasic.All",
    "Calendars.Read",
    "User.Read",
  ],
};

// Lazy singleton — only created in the browser to avoid SSR issues
let _msalInstance: any = null;

async function getMsalInstance() {
  if (_msalInstance) return _msalInstance;
  const { PublicClientApplication } = await import('@azure/msal-browser');
  _msalInstance = new PublicClientApplication(msalConfig);
  await _msalInstance.initialize();
  return _msalInstance;
}

/**
 * Ensures the user is signed in, acquires a token for the given scopes,
 * and returns an initialized Microsoft Graph client.
 */
export async function getGraphClient(scopes: string[]): Promise<Client> {
  const { InteractionRequiredAuthError } = await import('@azure/msal-browser');
  const msalInstance = await getMsalInstance();

  let account = msalInstance.getAllAccounts()[0];
  if (!account) {
    const loginResponse = await msalInstance.loginPopup({ scopes });
    account = loginResponse.account;
    msalInstance.setActiveAccount(account);
    // Use the token from login directly — it already has the right scopes
    if (loginResponse.accessToken) {
      return Client.init({
        authProvider: (done: any) => done(null, loginResponse.accessToken),
        defaultVersion: 'v1.0',
      });
    }
  }
  msalInstance.setActiveAccount(account);

  const tokenResponse = await msalInstance.acquireTokenSilent({
    account,
    scopes,
    forceRefresh: false,
  }).catch(async (error: any) => {
    if (error instanceof InteractionRequiredAuthError) {
      return await msalInstance.acquireTokenPopup({ scopes });
    }
    throw error;
  });

  if (!tokenResponse) {
    throw new Error("Could not acquire token.");
  }

  const accessToken = tokenResponse.accessToken;

  return Client.init({
    authProvider: (done: any) => done(null, accessToken),
    defaultVersion: 'v1.0',
    debugLogging: false,
  });
}
