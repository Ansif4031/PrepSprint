package com.prepsprint.app;

import androidx.core.content.ContextCompat;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

@CapacitorPlugin(name = "GoogleLogin")
public class GoogleLoginPlugin extends Plugin {
    @PluginMethod
    public void signIn(PluginCall call) {
        String clientId = call.getString("clientId");
        if (clientId == null || clientId.isEmpty()) {
            call.reject("Missing web OAuth client ID", "missing-client");
            return;
        }
        GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(clientId).build();
        GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
        CredentialManager.create(getActivity()).getCredentialAsync(
            getActivity(), request, null, ContextCompat.getMainExecutor(getActivity()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    try {
                        GoogleIdTokenCredential token = GoogleIdTokenCredential.createFrom(response.getCredential().getData());
                        JSObject result = new JSObject();
                        result.put("idToken", token.getIdToken());
                        call.resolve(result);
                    } catch (Exception e) {
                        call.reject("Invalid Google credential", "invalid-token");
                    }
                }

                @Override
                public void onError(GetCredentialException error) {
                    call.reject("Google sign-in failed", error instanceof GetCredentialCancellationException
                        ? "auth/popup-closed-by-user" : "android-sign-in");
                }
            });
    }
}
