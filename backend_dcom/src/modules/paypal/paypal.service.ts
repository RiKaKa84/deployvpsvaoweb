import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import * as paypal from 'paypal-rest-sdk';
import { Payment } from 'paypal-rest-sdk';
import { CreatePaymentDto } from './dtos/create-payment.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EmitCommand } from 'src/common/common.emit.command';
import { InjectModel } from '@nestjs/mongoose';
import { PAY_MODEL } from './schemas/pay.schema';
import { Model } from 'mongoose';
import { PayDocument } from './interfaces/pay.interface';
import { CreatePayDto } from './dtos/create-pay.dto';
import { PAY_TYPE } from './pay.constant';
import { DepositTokenDto } from '../token/dtos/deposit-token.dto';
import { TOKEN_TRANSACTION_TYPE } from '../token/token.constant';
import { GetTransactionPayDto } from './dtos/get-transaction.dto';
import { CommonReturn, paginating, paginatingFind } from 'src/common/helpers';
import { EReturnStatus } from 'src/common/common.constant';
import { CreatePayoutDto } from './dtos/create-payout.dto';
import { TokenUserService } from '../token/token.service';
@Injectable()
export class PaypalService {
  constructor(
    @InjectModel(PAY_MODEL)
    private readonly PayModel: Model<PayDocument>,
    private readonly eventEmit: EventEmitter2,
    private readonly tokenService: TokenUserService,
  ) {
    paypal.configure({
      mode: 'sandbox', // or 'live' for production
      client_id: process.env.CLIENT_ID,
      client_secret: process.env.CLIENT_SECRET,
    });
  }

  async createPayment(createPaymentInput: CreatePaymentDto, userId: string) {
    const { amount, description } = createPaymentInput;
    const create_payment_json: Payment = {
      intent: 'sale',
      payer: {
        payment_method: 'paypal',
      },
      redirect_urls: {
        return_url: `${process.env.BE_URL}/paypal/success?userId=${userId}&amount=${amount}`,
        cancel_url: `${process.env.BE_URL}/cancel`,
      },
      transactions: [
        {
          amount: {
            currency: 'USD',
            total: amount.toFixed(2),
          },
          description,
        },
      ],
    };
    paypal.payment.create(create_payment_json, (error, payment) => {
      if (error) {
        throw error;
      } else {
        for (let i = 0; i < payment.links.length; i++) {
          if (payment.links[i].rel === 'approval_url') {
            this.eventEmit.emit(EmitCommand.PAYPAL_PAYMENT, {
              url: payment.links[i].href,
              userId,
            });
            return payment.links[i].href;
          }
        }
      }
    });
  }
  async paySuccess(req: any, res: any) {
    const payerId = req.query.PayerID;
    const paymentId = req.query.paymentId;
    const { userId, amount } = req.query;
    const execute_payment_json = {
      payer_id: payerId,
      transactions: [
        {
          amount: {
            currency: 'USD',
            total: amount || 1,
          },
        },
      ],
    };

    // Obtains the transaction details from paypal
    paypal.payment.execute(
      paymentId,
      execute_payment_json,
      (error, payment) => {
        //When error occurs when due to non-existent transaction, throw an error else log the transaction details in the console then send a Success string reposponse to the user.
        if (error) {
          console.log(error.response);
          throw error;
        } else {
          if (payment.state === 'approved') {
            //
            const createPayBody: CreatePayDto = {
              amount,
              ownerId: userId,
              type: PAY_TYPE.DEPOSIT,
              emailPayer: payment.payer['payer_info'].email,
              emailPayee: payment.transactions[0].payee.email,
              state: payment.state,
              transactionId:
                payment.transactions[0].related_resources[0].sale.id,
              transaction_fee: Number(
                payment.transactions[0].related_resources[0].sale
                  .transaction_fee.value,
              ),
            };
            console.log(createPayBody);
            this.createPay(createPayBody);
            res.redirect(`${(process.env.FE_URL || 'http://localhost:3000').split(',')[0].trim()}/wallet`);
          }
        }
      },
    );
  }

  async createPay(createPayInput: CreatePayDto) {
    const { amount, ownerId, transaction_fee } = createPayInput;
    const pay = await this.PayModel.create({ ...createPayInput });
    const tokenTranBody: DepositTokenDto = {
      payId: pay._id,
      quantityToken: Math.ceil((amount - transaction_fee) * 100),
      receiverId: ownerId,
      type: TOKEN_TRANSACTION_TYPE.DEPOSIT,
    };
    this.eventEmit.emit(EmitCommand.DEPOSIT_TOKEN, tokenTranBody);
  }

  async getTransactionPay(
    userId: string,
    getTransactionPayInput: GetTransactionPayDto,
  ) {
    const { page, limit } = getTransactionPayInput;
    const vPage = page && Number(page) > 0 ? Number(page) : 1;
    const vLimit = limit && Number(limit) > 0 ? Number(limit) : 10;
    const offset = (vPage - 1) * vLimit;
    const totalDoc = await this.PayModel.countDocuments({
      ownerId: userId,
      isDeleted: false,
    });
    console.log(totalDoc);
    const payTran = await this.PayModel.find({
      isDeleted: false,
      ownerId: userId,
    })
      .sort({
        createdAt: -1,
      })
      .skip(offset)
      .limit(vLimit);

    const pageDetail = paginatingFind(totalDoc, vPage, vLimit);

    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { pageDetail, payTran },
      message: 'Get pay transaction successfully',
    });
  }

  async createPayout(userId: string, createPayoutInput: CreatePayoutDto) {
    const { amount, receiver } = createPayoutInput;
    const token = await this.tokenService.getCurrentTokenByUserId(userId);
    console.log('amount', amount);
    if (token.currentTotal < amount) {
      throw new BadRequestException('You do not have enough quantity');
    }
    const sender_batch_id = Math.random().toString(36).substring(9);

    const create_payout_json = {
      sender_batch_header: {
        sender_batch_id: sender_batch_id,
        email_subject: 'You have a payment',
      },
      items: [
        {
          recipient_type: 'EMAIL',
          amount: {
            value: amount/100,
            currency: 'USD',
          },
          receiver: receiver,
          note: 'Thank you.',
          sender_item_id: 'item_3',
        },
      ],
    };

    // let sync_mode = 'true';
    paypal.payout.create(create_payout_json, (error, payout) => {
      if (error) {
        console.log(error.response);
        throw error;
      } else {
        paypal.payout.get(
          payout.batch_header.payout_batch_id,
          async (error, payout) => {
            if (error) {
              console.log(error);
              throw error;
            } else {
              console.log('Get Payout Response');
              console.log(JSON.stringify(payout));
              // resolve(payout);
              const createPayInput: CreatePayDto = {
                amount,
                emailPayee: receiver,
                emailPayer: 'admin',
                ownerId: userId,
                state: 'completed',
                transaction_fee: payout.batch_header.fees.value,
                type: PAY_TYPE.WITHDRAW,
                transactionId: payout.items[0].payout_item_id,
              };
              await this.createPayWithPayout(createPayInput);
            }
          },
        );
      }
    });
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: {},
      message: 'Payout successfully.',
    });
  }

  async returnPayout(payout: any) {
    return CommonReturn({
      status: EReturnStatus.SUCCESS,
      statusCode: HttpStatus.OK,
      data: { payout },
      message: 'Payout successfully.',
    });
  }

  async createPayWithPayout(createPayInput: CreatePayDto) {
    const { amount, ownerId, transaction_fee } = createPayInput;
    const pay = await this.PayModel.create({ ...createPayInput });
    const tokenTranBody: DepositTokenDto = {
      payId: pay._id,
      quantityToken: Math.ceil(amount),
      receiverId: ownerId,
      type: TOKEN_TRANSACTION_TYPE.WITHDRAW,
    };
    this.eventEmit.emit(EmitCommand.WITHDRAW_TOKEN, tokenTranBody);
  }
}
