package eu.twofuture.domov;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/** Malý server v domácej sieti: Home Assistant sem posiela údaje cez POST /state. */
class StateServer extends Thread {
    interface Sink { boolean accept(InetAddress from, String json); }
    static final int PORT = 7980;
    private static final int MAX = 256 * 1024;
    private final Sink sink;
    private volatile ServerSocket socket;
    private volatile boolean running = true;

    StateServer(Sink sink) { super("state"); this.sink = sink; setDaemon(true); }

    @Override public void run() {
        while (running) {
            try (ServerSocket s = new ServerSocket(PORT)) {
                socket = s;
                while (running) {
                    try (Socket c = s.accept()) { c.setSoTimeout(4000); handle(c); }
                    catch (IOException | RuntimeException ignored) { }
                }
            } catch (IOException e) {
                try { Thread.sleep(2000); } catch (InterruptedException x) { return; }
            }
        }
    }

    private void handle(Socket c) throws IOException {
        InputStream in = c.getInputStream();
        String first = line(in);
        int length = 0;
        for (String h = line(in); !h.isEmpty(); h = line(in))
            if (h.toLowerCase().startsWith("content-length:")) length = Integer.parseInt(h.substring(15).trim());
        int code = 404;
        if (first.startsWith("POST /state ")) {
            if (length <= 0 || length > MAX) code = 400;
            else {
                byte[] b = new byte[length];
                int n = 0;
                while (n < length) { int r = in.read(b, n, length - n); if (r < 0) break; n += r; }
                code = n == length && sink.accept(c.getInetAddress(), new String(b, StandardCharsets.UTF_8)) ? 200 : 403;
            }
        }
        c.getOutputStream().write(("HTTP/1.1 " + code + " \r\nContent-Length: 0\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
    }

    private static String line(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        for (int ch = in.read(); ch >= 0 && ch != '\n'; ch = in.read()) {
            if (ch != '\r') o.write(ch);
            if (o.size() > 8192) throw new IOException("long header");
        }
        return o.toString("US-ASCII");
    }

    void close() {
        running = false;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
    }
}
