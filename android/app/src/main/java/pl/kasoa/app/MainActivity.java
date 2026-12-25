
package pl.kasoa.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.os.Bundle;

import androidx.activity.EdgeToEdge;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String CHANNEL_ID = "kasoa_notifications";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(this);

        createNotificationChannel();
    }

    private void createNotificationChannel() {
        NotificationManager notificationManager =
                getSystemService(NotificationManager.class);

        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Kasoa notifications",
                NotificationManager.IMPORTANCE_HIGH
        );

        channel.setDescription("Important notifications from Kasoa");
        channel.enableVibration(true);

        notificationManager.createNotificationChannel(channel);
    }
}
