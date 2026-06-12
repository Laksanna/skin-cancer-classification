"""
SoftAttention Layer Implementation
Based on the custom attention mechanism used in the training code
"""
import tensorflow as tf
from tensorflow.keras.layers import Layer, Concatenate
from tensorflow.keras import backend as K


class SoftAttention(Layer):
    def __init__(self, ch, m=1, concat_with_x=False, aggregate=False, **kwargs):
        """
        ch: number of channels in input
        m: number of attention heads
        concat_with_x: if True, concatenate input with attention output
        aggregate: if True, aggregate channels
        """
        super(SoftAttention, self).__init__(**kwargs)
        self.channels = int(ch)
        self.multiheads = m
        self.concat_input_with_scaled = concat_with_x
        self.aggregate_channels = aggregate

    def build(self, input_shape):
        self.i_shape = input_shape  # input shape: [batch, H, W, C]

        # Conv kernel to produce attention maps per head
        self.kernel_conv = self.add_weight(
            shape=(3, 3, self.i_shape[-1], self.multiheads),
            initializer='he_uniform',
            name='kernel_conv'
        )
        self.bias_conv = self.add_weight(
            shape=(self.multiheads,),
            initializer='zeros',
            name='bias_conv'
        )
        super(SoftAttention, self).build(input_shape)

    def call(self, x):
        """
        x: [batch, H, W, C]
        returns: [attention_output, attention_maps]
        """
        # 2D convolution to generate attention maps for each head
        conv_maps = tf.nn.conv2d(
            x, self.kernel_conv, strides=1, padding='SAME'
        )
        conv_maps = tf.nn.bias_add(conv_maps, self.bias_conv)
        conv_maps = tf.nn.relu(conv_maps)

        # conv_maps shape: [batch, H, W, multiheads]
        # softmax along spatial dimensions (H*W) per head
        batch, H, W, heads = tf.shape(conv_maps)[0], tf.shape(conv_maps)[1], tf.shape(conv_maps)[2], tf.shape(conv_maps)[3]
        flat_maps = tf.reshape(conv_maps, [batch, H*W, heads])
        softmax_alpha = tf.nn.softmax(flat_maps, axis=1)
        softmax_alpha = tf.reshape(softmax_alpha, [batch, H, W, heads])  # [batch, H, W, heads]

        # Aggregate across heads if required
        if self.aggregate_channels:
            attention_map = tf.reduce_mean(softmax_alpha, axis=-1, keepdims=True)  # [batch, H, W, 1]
        else:
            attention_map = softmax_alpha  # [batch, H, W, multiheads]

        # Multiply attention with input
        if self.aggregate_channels:
            # broadcast across channels
            u = x * attention_map  # [batch, H, W, C] * [batch, H, W, 1] => broadcasting
        else:
            # If multiple heads, replicate x to match head dimension
            u = tf.concat([x * tf.expand_dims(attention_map[..., i], axis=-1) for i in range(self.multiheads)], axis=-1)

        # Optionally concatenate input with attention output
        if self.concat_input_with_scaled:
            out = Concatenate(axis=-1)([u, x])
        else:
            out = u

        return out, attention_map

    def compute_output_shape(self, input_shape):
        if self.aggregate_channels:
            out_shape = input_shape
        else:
            out_shape = (input_shape[0], input_shape[1], input_shape[2], input_shape[3]*self.multiheads)

        att_shape = (input_shape[0], input_shape[1], input_shape[2], self.multiheads if not self.aggregate_channels else 1)
        return [out_shape, att_shape]

    def get_config(self):
        config = super(SoftAttention, self).get_config()
        config.update({
            'ch': self.channels,
            'm': self.multiheads,
            'concat_with_x': self.concat_input_with_scaled,
            'aggregate': self.aggregate_channels
        })
        return config

